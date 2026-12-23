/**
 * @file Exposes the database queries behind the moderator Best of Year page.
 */

const db = require('../../db');
const { CONTEST_ENV_LEVEL } = require('../../env');

// The best_of_year view picks this calendar year's candidates; the page and the start
// endpoint both read it, so the contest is seeded with what the moderator previewed.
const INSERT_CANDIDATES = `INSERT INTO contest_entries (contest_id, entry_id)
  SELECT $1, entry_id FROM best_of_year
  ON CONFLICT (contest_id, entry_id) DO NOTHING`;

/**
 * Retrieves the current calendar year by the database's clock, which the best_of_year view
 * uses, so the page's year always matches its candidates.
 *
 * @returns {Promise<number|undefined>}
 */
exports.getCurrentYear = async () => {
  const row = await db.select(
    'SELECT EXTRACT(YEAR FROM now())::int AS year',
    [],
    true,
  );
  return row?.year;
};

/**
 * Retrieves the Best of Year candidates by contest month, then by average, flagging those
 * already in the given contest and how each one qualified: a top-three finish in its contest,
 * being the best entry of one of the year's top 30 contestants, or both.
 *
 * @param {string} contestId - The year's Best of Year contest id, whether or not it exists.
 * @returns {Promise<Array<Object>>}
 */
exports.getCandidates = async (contestId) => db.select(
  `WITH top_contestants AS (
     -- The same top 30 as the best_of_year view.
     SELECT "user" FROM annual_standings ORDER BY total DESC LIMIT 30
   )
   SELECT
     b.entry_id,
     b."user",
     b.contest_name,
     c.date::text AS contest_date,
     b.entry_name,
     b.average,
     e.background_color,
     (cs.rank <= 3) AS is_top_three,
     (
       b."user" IN (SELECT "user" FROM top_contestants)
       -- Unrounded, like the view, so entries the view's rounding ties aren't both flagged.
       AND cs.average = MAX(cs.average) OVER (PARTITION BY b."user")
     ) AS is_top_contestant_best,
     (ce.entry_id IS NOT NULL) AS in_contest
   FROM best_of_year b
   JOIN entries e ON e.id = b.entry_id
   JOIN contest_entries source_ce ON source_ce.entry_id = b.entry_id
   JOIN contests c
     ON c.id = source_ce.contest_id AND c.name = b.contest_name AND c.year_end = false
   JOIN contests_summary cs ON cs.contest_id = c.id AND cs.entry_id = b.entry_id
   LEFT JOIN contest_entries ce
     ON ce.entry_id = b.entry_id AND ce.contest_id = $1
   ORDER BY c.date, b.average DESC, b.entry_name`,
  [contestId],
);

/**
 * Retrieves the given contest's entries that aren't Best of Year candidates (any more), which
 * happens if results change after the contest was seeded.
 *
 * @param {string} contestId
 * @returns {Promise<Array<{ entryId: string, entryName: string, user: string }>>}
 */
exports.getNonCandidateEntries = async (contestId) => db.select(
  `SELECT ce.entry_id, e.name AS entry_name, e."user"
   FROM contest_entries ce
   JOIN entries e ON e.id = ce.entry_id
   WHERE ce.contest_id = $1
     AND NOT EXISTS (SELECT 1 FROM best_of_year b WHERE b.entry_id = ce.entry_id)
   ORDER BY e.name`,
  [contestId],
);

/**
 * Retrieves the months of the given year that have no regular contest, counting only contests
 * visible at this environment's contest level. Best of Year needs one for every month.
 *
 * @param {number} year
 * @returns {Promise<Array<{ month: string }>>} The months' names (e.g. "December"), in order.
 */
exports.getMonthsWithoutContest = async (year) => db.select(
  `SELECT to_char(make_date($2, m, 1), 'FMMonth') AS month
   FROM generate_series(1, 12) AS m
   WHERE NOT EXISTS (
     SELECT 1
     FROM contests
     WHERE year_end = false
       AND env_level >= $1
       AND EXTRACT(YEAR FROM date) = $2
       AND EXTRACT(MONTH FROM date) = m
   )
   ORDER BY m`,
  [CONTEST_ENV_LEVEL, year],
);

/**
 * Retrieves the regular contests dated in the given year whose results aren't certified,
 * counting only contests visible at this environment's contest level.
 *
 * @param {number} year
 * @returns {Promise<Array<{ id: string, name: string }>>}
 */
exports.getUncertifiedContestsForYear = async (year) => db.select(
  `SELECT id, name
   FROM contests
   WHERE year_end = false
     AND results_certified = false
     AND env_level >= $1
     AND EXTRACT(YEAR FROM date) = $2
   ORDER BY date`,
  [CONTEST_ENV_LEVEL, year],
);

/**
 * Retrieves a contest with its entry count, for showing an existing Best of Year contest.
 *
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
exports.getContestWithEntryCount = async (id) => db.select(
  `SELECT
     c.id,
     c.name,
     c.prompt,
     c.vote_start,
     c.vote_end,
     c.results_certified,
     (SELECT COUNT(*)::int FROM contest_entries ce WHERE ce.contest_id = c.id) AS entry_count
   FROM contests c
   WHERE c.id = $1`,
  [id],
  true,
);

/**
 * Creates the Best of Year contest and seeds its entries from the best_of_year view, in one
 * transaction. It has no submission window. Rolls back, and throws a NoCandidatesError, if
 * the view has no entries to seed.
 *
 * @param {Object} contest
 * @returns {Promise<number>} The number of entries added.
 */
exports.createBestOfYearContest = async ({
  id,
  name,
  date,
  prompt,
  voteStart,
  voteEnd,
}) => db.tx(async (t) => {
  await t.none(
    `INSERT INTO contests
       (id, name, date, year_end, prompt, submission_start, submission_end, vote_start, vote_end)
     VALUES ($1, $2, $3, true, $4, NULL, NULL, $5, $6)`,
    [id, name, date, prompt, voteStart, voteEnd],
  );
  const { rowCount } = await t.result(INSERT_CANDIDATES, [id]);
  if (!rowCount) {
    const err = new Error('There are no Best of Year candidates to add.');
    err.name = 'NoCandidatesError';
    throw err;
  }
  return rowCount;
});

/**
 * Saves a moderator's edit to the Best of Year contest, unless its results are certified.
 *
 * @param {Object} contest
 * @returns {Promise<boolean>} Whether the contest was updated.
 */
exports.updateBestOfYearContest = async ({
  id, prompt, voteStart, voteEnd,
}) => {
  const updated = await db.any(
    `UPDATE contests
     SET prompt = $2, vote_start = $3, vote_end = $4
     WHERE id = $1 AND year_end = true AND results_certified = false
     RETURNING id`,
    [id, prompt, voteStart, voteEnd],
  );
  return updated.length > 0;
};
