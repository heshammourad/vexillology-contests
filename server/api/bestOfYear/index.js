/**
 * @file The moderator Best of Year page: previews the year's candidates and starts the
 * year-end contest, seeded from the best_of_year view. The page owns year-end contests, which
 * Manage Contests (../modContests) leaves out.
 */

const { isBefore } = require('date-fns');

const {
  getBestOfYearDefaults,
  getNextContestOverlapError,
  getScheduleOrderError,
} = require('../../contestSchedule');
const { createLogger } = require('../../logger');
const { generateImagePath } = require('../../util');
const { getNextContest, getPreviousContest } = require('../modContests/db');

const {
  createBestOfYearContest,
  getCandidates,
  getContestWithEntryCount,
  getCurrentYear,
  getMonthsWithoutContest,
  getUncertifiedContestsForYear,
} = require('./db');

const logger = createLogger('API/MOD_BEST_OF_YEAR');

// Postgres's unique_violation, raised when two Start requests race to create the contest.
const UNIQUE_VIOLATION = '23505';

const getAlreadyStartedError = (name) => `"${name}" has already been started.`;

/**
 * Loads what both endpoints check against: the year's defaults, its contest if it's been
 * started, the months still without a regular contest, the regular contests still awaiting
 * certification, and the neighbouring contests the vote window has to fit between.
 */
const getState = async () => {
  // The best_of_year view only covers the current calendar year, so the page does too.
  const year = await getCurrentYear();
  if (!year) {
    throw new Error('Failed to load the current year');
  }
  const defaults = getBestOfYearDefaults(year);
  const [
    contest,
    monthsWithoutContest,
    uncertifiedContests,
    previousContest,
    nextContest,
  ] = await Promise.all([
    getContestWithEntryCount(defaults.id),
    getMonthsWithoutContest(year),
    getUncertifiedContestsForYear(year),
    getPreviousContest(defaults.date),
    getNextContest(defaults.date),
  ]);
  if (!monthsWithoutContest || !uncertifiedContests) {
    throw new Error("Failed to load the year's contests");
  }
  return {
    year,
    defaults,
    contest,
    monthsWithoutContest: monthsWithoutContest.map(({ month }) => month),
    uncertifiedContests,
    previousContest,
    nextContest,
  };
};

/**
 * Validates a start request's prompt and vote window.
 *
 * @returns {string|null} An error message, or null if the body is valid.
 */
const getBodyError = (
  { prompt, voteStart, voteEnd },
  { previousContest, nextContest },
) => {
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return 'Prompt is required.';
  }
  if (!voteStart || !voteEnd) {
    return 'Vote start and end times are required.';
  }
  const scheduleError = getScheduleOrderError({ voteStart, voteEnd });
  if (scheduleError) {
    return scheduleError;
  }
  if (isBefore(new Date(voteStart), new Date())) {
    return 'Vote start cannot be in the past.';
  }
  if (
    previousContest
    && isBefore(new Date(voteStart), previousContest.voteEnd)
  ) {
    return `Vote start can't be before "${previousContest.name}"'s voting window ends.`;
  }
  return getNextContestOverlapError(voteEnd, nextContest);
};

/**
 * Best of Year can start only once every month has a regular contest and every one of them
 * is certified. Otherwise a month whose contest hasn't been created yet would be left out.
 *
 * @returns {string|null} An error message, or null if the year is ready.
 */
const getYearNotReadyError = ({ monthsWithoutContest, uncertifiedContests }) => {
  if (monthsWithoutContest.length) {
    return `Every month needs a contest first. Still missing: ${monthsWithoutContest.join(
      ', ',
    )}.`;
  }
  if (uncertifiedContests.length) {
    return `Certify the results of every contest this year first: ${uncertifiedContests
      .map(({ name }) => name)
      .join(', ')}.`;
  }
  return null;
};

exports.get = async (req, res) => {
  try {
    const {
      year,
      defaults,
      contest,
      monthsWithoutContest,
      uncertifiedContests,
      previousContest,
      nextContest,
    } = await getState();
    const candidates = await getCandidates(defaults.id);
    if (!candidates) {
      throw new Error('Failed to load candidates');
    }
    res.send({
      year,
      defaults,
      contest,
      candidates: candidates.map((candidate) => ({
        ...candidate,
        imagePath: generateImagePath(candidate.entryId),
      })),
      monthsWithoutContest,
      uncertifiedContests,
      previousContestName: previousContest?.name || null,
      previousContestVoteEnd: previousContest?.voteEnd || null,
      nextContestName: nextContest?.name || null,
      nextContestSubmissionStart: nextContest?.submissionStart || null,
    });
  } catch (err) {
    logger.error(`Error getting /mod/bestOfYear: ${err.message || err}`);
    res.status(500).send();
  }
};

exports.post = async ({ body }, res) => {
  logger.debug(`Posting /mod/bestOfYear with body: ${JSON.stringify(body)}`);
  let defaults;
  try {
    const state = await getState();
    const { contest } = state;
    ({ defaults } = state);
    if (contest) {
      res.status(400).send(getAlreadyStartedError(contest.name));
      return;
    }
    const error = getYearNotReadyError(state) || getBodyError(body, state);
    if (error) {
      res.status(400).send(error);
      return;
    }

    const entryCount = await createBestOfYearContest({
      ...defaults,
      prompt: body.prompt.trim(),
      voteStart: body.voteStart,
      voteEnd: body.voteEnd,
    });
    logger.info(
      `Started '${defaults.name}' (${defaults.id}) with ${entryCount} entries`,
    );
    res.status(201).send({ id: defaults.id, entryCount });
  } catch (err) {
    if (err.name === 'NoCandidatesError') {
      res.status(400).send(err.message);
      return;
    }
    // Another moderator's Start created the contest after this request's check.
    if (err.code === UNIQUE_VIOLATION && defaults) {
      res.status(400).send(getAlreadyStartedError(defaults.name));
      return;
    }
    logger.error(`Error posting /mod/bestOfYear: ${err.message || err}`);
    res.status(500).send('Failed to start the contest');
  }
};
