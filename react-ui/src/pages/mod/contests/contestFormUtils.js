/**
 * Pure helpers for the contest form. Months are 'YYYY-MM' strings (the month input's value);
 * a contest's date is always the 1st of its month.
 */

import addMonths from 'date-fns/addMonths';
import format from 'date-fns/format';
import getDate from 'date-fns/getDate';
import isAfter from 'date-fns/isAfter';
import isBefore from 'date-fns/isBefore';
import parseISO from 'date-fns/parseISO';
import startOfMonth from 'date-fns/startOfMonth';
import subMinutes from 'date-fns/subMinutes';

import {
  formatEasternDay,
  formatEasternTime,
  isEasternMidnight,
  toDateOrNull,
} from '../../../common/dateUtils';

const MONTH_FORMAT = 'yyyy-MM';

// Past this day of the month, a new contest defaults to next month instead of this one.
const LAST_DAY_TO_DEFAULT_TO_CURRENT_MONTH = 7;

export const getContestDate = (month) => `${month}-01`;

export const getCurrentMonth = () => format(new Date(), MONTH_FORMAT);

export const getDefaultMonth = () => {
  const today = new Date();
  return format(
    getDate(today) > LAST_DAY_TO_DEFAULT_TO_CURRENT_MONTH
      ? addMonths(today, 1)
      : today,
    MONTH_FORMAT,
  );
};

export const getMonthLabel = (month) => (month ? format(parseISO(getContestDate(month)), 'MMMM yyyy') : '');

// A contest's 'YYYY-MM-DD' date as its short month name, e.g. 'Jan'.
export const getShortMonthName = (contestDate) => format(parseISO(contestDate), 'MMM');

export const getPastMonthError = (month) => {
  const isPast = month
    && isBefore(parseISO(getContestDate(month)), startOfMonth(new Date()));
  return isPast ? 'Contest month cannot be in the past.' : null;
};

const CLOSING_FIELDS = ['submissionEnd', 'voteEnd'];

/**
 * Describes a schedule field's value as the day an announcement would name. A window that
 * closes at midnight closes at the end of the day before, which is easy to get wrong when
 * copying a "deadline is Wednesday 16th" announcement into the form.
 *
 * @param {string} field - A key of SCHEDULE_FIELDS.
 * @param {string} value - The field's datetime-local value, or a server timestamp.
 * @returns {string|null}
 */
export const getScheduleHint = (field, value) => {
  const date = toDateOrNull(value);
  if (!date) {
    return null;
  }
  const closes = CLOSING_FIELDS.includes(field);
  // Worded separately from contestDates.js on purpose: a moderator needs to see which day a
  // midnight boundary falls on, while entrants need a clock time to submit by.
  if (isEasternMidnight(date)) {
    return closes
      ? `Closes at the end of ${formatEasternDay(subMinutes(date, 1))} (ET).`
      : `Opens at the start of ${formatEasternDay(date)} (ET).`;
  }
  return `${closes ? 'Closes' : 'Opens'} ${formatEasternDay(
    date,
  )} at ${formatEasternTime(date)}.`;
};

/**
 * Checks that the submission/vote windows are in order and, once the month's bounds are
 * known, that submission end and the vote window fall within the month (ET). The contest
 * may open before the month, but not before the previous contest's voting ends, and voting
 * must end before the next contest's submissions open. A contest opens with its submissions,
 * or with its voting when it has no submission window (Best of Year). Mirrors the server's
 * checks.
 *
 * @param {Object} schedule - datetime-local values or Dates for the four fields.
 * @param {Object} monthSchedule - The /mod/contestSchedule response for the month, or any
 *   object with its neighbouring-contest fields.
 * @returns {Object} A map of field name to error message.
 */
export const getScheduleErrors = (schedule, monthSchedule) => {
  const submissionStart = toDateOrNull(schedule.submissionStart);
  const submissionEnd = toDateOrNull(schedule.submissionEnd);
  const voteStart = toDateOrNull(schedule.voteStart);
  const voteEnd = toDateOrNull(schedule.voteEnd);
  const monthStart = toDateOrNull(monthSchedule.monthStart);
  const monthEnd = toDateOrNull(monthSchedule.monthEnd);
  const previousVoteEnd = toDateOrNull(monthSchedule.previousContestVoteEnd);
  const nextSubmissionStart = toDateOrNull(
    monthSchedule.nextContestSubmissionStart,
  );
  const isInMonth = (value) => !monthStart
    || !monthEnd
    || (!isBefore(value, monthStart) && isBefore(value, monthEnd));

  const errors = {};
  if (
    submissionStart
    && submissionEnd
    && !isBefore(submissionStart, submissionEnd)
  ) {
    errors.submissionEnd = 'Must be after submission start.';
  } else if (submissionEnd && !isInMonth(submissionEnd)) {
    errors.submissionEnd = 'Must fall within the selected month.';
  }

  if (submissionEnd && voteStart && isBefore(voteStart, submissionEnd)) {
    errors.voteStart = 'Must not be before submission end.';
  } else if (voteStart && !isInMonth(voteStart)) {
    errors.voteStart = 'Must fall within the selected month.';
  }

  if (voteStart && voteEnd && !isBefore(voteStart, voteEnd)) {
    errors.voteEnd = 'Must be after vote start.';
  } else if (voteEnd && !isInMonth(voteEnd)) {
    errors.voteEnd = 'Must fall within the selected month.';
  } else if (
    voteEnd
    && nextSubmissionStart
    && isAfter(voteEnd, nextSubmissionStart)
  ) {
    errors.voteEnd = `Can't be after "${monthSchedule.nextContestName}"'s submissions open.`;
  }

  const openingField = submissionStart ? 'submissionStart' : 'voteStart';
  const opensAt = submissionStart || voteStart;
  if (
    !errors[openingField]
    && opensAt
    && previousVoteEnd
    && isBefore(opensAt, previousVoteEnd)
  ) {
    errors[
      openingField
    ] = `Can't be before "${monthSchedule.previousContestName}"'s voting window ends.`;
  }

  return errors;
};

/**
 * Describes what saving an edited schedule would do to voting that's open now: close it, or
 * pause it until a later start.
 *
 * @param {Object} savedSchedule - The contest's saved voteStart and voteEnd, if it has any.
 * @param {Object} schedule - The edited voteStart and voteEnd, as datetime-local values or Dates.
 * @returns {string|null} A warning, or null if voting isn't open or stays open.
 */
export const getOpenVotingWarning = (savedSchedule, schedule) => {
  const now = new Date();
  const savedVoteStart = toDateOrNull(savedSchedule?.voteStart);
  const savedVoteEnd = toDateOrNull(savedSchedule?.voteEnd);
  const isVotingOpen = savedVoteStart
    && savedVoteEnd
    && !isAfter(savedVoteStart, now)
    && isAfter(savedVoteEnd, now);
  const voteStart = toDateOrNull(schedule.voteStart);
  const voteEnd = toDateOrNull(schedule.voteEnd);
  // An end that isn't after the start can't be saved, and getScheduleErrors flags it.
  if (
    !isVotingOpen
    || !voteStart
    || !voteEnd
    || !isBefore(voteStart, voteEnd)
  ) {
    return null;
  }
  if (isAfter(voteStart, now)) {
    return 'Voting is open now. Saving this vote start pauses voting and hides the entries until then.';
  }
  if (!isAfter(voteEnd, now)) {
    return 'Voting is open now. Saving this vote end closes it immediately.';
  }
  return null;
};

const MARKDOWN_LINK_PATTERN = /\[([^\]]*)\]\(([^)]+)\)/g;
// The submission page itself, but not its rules page (that's RULES_URL_PATTERN's job).
const SUBMISSION_URL_PATTERN = /(?:vexillologycontests\.com|^|["'(\s])\/submission\b(?!\/rules)/i;
// The imgur post the rules are usually linked to (lm0yPy7), plus our own rules page - matched
// by URL rather than link text, since a prompt could plausibly mention "rules" for other reasons.
const RULES_URL_PATTERN = /imgur\.com\/(?:a\/)?lm0yPy7\b|\/submission\/rules\b/i;

const MONTH_PATTERN = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b';
// An abbreviated month's full stop, which would otherwise look like the end of a sentence.
const ABBREVIATED_MONTH_PATTERN = /\b(jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\./gi;
const DAY_PATTERN = '\\b\\d{1,2}(?:st|nd|rd|th)?\\b';
// '16th December', '19-27th of November' or 'December 16th', with the year if there is one.
const DATE_PATTERN = new RegExp(
  `(?:${DAY_PATTERN}\\s+(?:of\\s+)?${MONTH_PATTERN}|\\b${MONTH_PATTERN}\\s+${DAY_PATTERN})(?:,?\\s+(\\d{4})\\b)?`,
  'gi',
);
const SCHEDULE_WORD_PATTERN = /\b(?:deadlines?|submit|submissions?|vot(?:e|es|ing)|window)\b/i;

// A lowercase 'may' is almost always the verb ("the first 20 may submit"), not the month.
const LOWERCASE_MAY_PATTERN = /\bmay\b/;

// Whether a sentence gives a submission or voting date. A date with another year is part of
// the theme ("the vote for independence on July 2, 1776"), not the contest's schedule.
const hasScheduleDate = (sentence, contestYear) => SCHEDULE_WORD_PATTERN.test(sentence)
  && Array.from(sentence.matchAll(DATE_PATTERN)).some(
    ([date, year]) => !LOWERCASE_MAY_PATTERN.test(date)
      && (!year || !contestYear || year === contestYear),
  );

/**
 * Reddit-authored prompts are often pasted in with things the submission page already shows
 * below the prompt: the rules, the contest's dates, and links back to the submission page
 * itself. Flags those so a moderator doesn't show them twice, or show dates that disagree
 * with the schedule.
 *
 * @param {string} prompt
 * @param {string} month - The contest's 'YYYY-MM' month.
 * @returns {string[]} Descriptions of the duplicated content found, if any.
 */
export const getDuplicateContentWarnings = (prompt, month) => {
  const urls = Array.from(
    prompt.matchAll(MARKDOWN_LINK_PATTERN),
    ([, , url]) => url,
  );
  const sentences = prompt
    .replace(MARKDOWN_LINK_PATTERN, '$1')
    .replace(ABBREVIATED_MONTH_PATTERN, '$1')
    .split(/\n|[.!?]\s+/);
  const warnings = [];
  if (urls.some((url) => RULES_URL_PATTERN.test(url))) {
    warnings.push('a link to the contest rules');
  }
  if (urls.some((url) => SUBMISSION_URL_PATTERN.test(url))) {
    warnings.push('a link to the submission page');
  }
  if (
    sentences.some((sentence) => hasScheduleDate(sentence, month.slice(0, 4)))
  ) {
    warnings.push('submission or voting dates');
  }
  return warnings;
};
