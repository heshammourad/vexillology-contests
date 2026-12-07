/**
 * @file The moderator Best of Year page: previews the year's candidates and starts the
 * year-end contest, seeded from the best_of_year view. The page owns year-end contests, which
 * Manage Contests (../modContests) leaves out.
 */

const { isAfter, isBefore } = require('date-fns');

const {
  getBestOfYearDefaults,
  getScheduleOrderError,
} = require('../../contestSchedule');
const { createLogger } = require('../../logger');
const { getNextContest, getPreviousContest } = require('../modContests/db');

const {
  createBestOfYearContest,
  getCandidates,
  getContestWithEntryCount,
  getUncertifiedContestsForYear,
} = require('./db');

const logger = createLogger('API/MOD_BEST_OF_YEAR');

// The best_of_year view only covers the current calendar year, so the page does too.
const getCurrentYear = () => new Date().getFullYear();

/**
 * Loads what both endpoints check against: the year's defaults, its contest if it's been
 * started, the regular contests still awaiting certification, and the neighbouring contests
 * the vote window has to fit between.
 */
const getState = async () => {
  const year = getCurrentYear();
  const defaults = getBestOfYearDefaults(year);
  const [contest, uncertifiedContests, previousContest, nextContest] = await Promise.all([
    getContestWithEntryCount(defaults.id),
    getUncertifiedContestsForYear(year),
    getPreviousContest(defaults.date),
    getNextContest(defaults.date),
  ]);
  if (!uncertifiedContests) {
    throw new Error('Failed to load uncertified contests');
  }
  return {
    year,
    defaults,
    contest,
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
  if (nextContest && isAfter(new Date(voteEnd), nextContest.submissionStart)) {
    return `Vote end can't be after "${nextContest.name}"'s submissions open.`;
  }
  return null;
};

const getUncertifiedError = (uncertifiedContests) => (uncertifiedContests.length
  ? `Certify the results of every contest this year first: ${uncertifiedContests
    .map(({ name }) => name)
    .join(', ')}.`
  : null);

exports.get = async (req, res) => {
  try {
    const {
      year,
      defaults,
      contest,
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
      candidates,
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
  try {
    const state = await getState();
    const { defaults, contest, uncertifiedContests } = state;
    if (contest) {
      res.status(400).send(`"${contest.name}" has already been started.`);
      return;
    }
    const error = getUncertifiedError(uncertifiedContests) || getBodyError(body, state);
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
    logger.error(`Error posting /mod/bestOfYear: ${err.message || err}`);
    res.status(500).send('Failed to start the contest');
  }
};
