/**
 * Describes a contest's schedule in words, always in the time zone contests run on.
 */

import subMinutes from 'date-fns/subMinutes';

import {
  formatEasternDay,
  formatEasternTime,
  isEasternMidnight,
  toDateOrNull,
} from './dateUtils';

// Midnight is ambiguous as a deadline, so a window that closes then is described as closing
// at 11:59 PM the day before.
const formatClosing = (date) => {
  const closing = isEasternMidnight(date) ? subMinutes(date, 1) : date;
  return `${formatEasternDay(closing)}, ${formatEasternTime(closing)}`;
};

const formatOpening = (date) => (isEasternMidnight(date)
  ? formatEasternDay(date)
  : `${formatEasternDay(date)}, ${formatEasternTime(date)}`);

/**
 * The dates an entrant needs, ready to show or copy. Dates that are missing or invalid are
 * left out.
 *
 * @param {Object} schedule - datetime-local values or timestamps for submissionEnd,
 *   voteStart and voteEnd.
 * @returns {{ label: string, text: string }[]}
 */
const getContestDates = (schedule) => {
  const submissionEnd = toDateOrNull(schedule.submissionEnd);
  const voteStart = toDateOrNull(schedule.voteStart);
  const voteEnd = toDateOrNull(schedule.voteEnd);

  const dates = [];
  if (submissionEnd) {
    dates.push({
      label: 'Submission deadline',
      text: formatClosing(submissionEnd),
    });
  }
  if (voteStart && voteEnd) {
    dates.push({
      label: 'Voting',
      text: `${formatOpening(voteStart)} through ${formatClosing(voteEnd)}`,
    });
  }
  return dates;
};

export default getContestDates;
