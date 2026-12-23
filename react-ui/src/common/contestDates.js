/**
 * Describes a contest's schedule in words, in the time zone contests run on and in the
 * browser's.
 */

import subMinutes from 'date-fns/subMinutes';

import {
  formatEasternDay,
  formatEasternTime,
  formatLocalDateTime,
  getEasternOffset,
  isEasternMidnight,
  isLocalTimeEastern,
  toDateOrNull,
} from './dateUtils';

// Midnight is ambiguous as a deadline, so a window that closes then is described as closing
// at 11:59 PM the day before.
const getClosing = (date) => (isEasternMidnight(date) ? subMinutes(date, 1) : date);

const formatClosing = (closing) => `${formatEasternDay(closing)}, ${formatEasternTime(
  closing,
)} (${getEasternOffset(closing)})`;

const formatOpening = (date) => (isEasternMidnight(date)
  ? formatEasternDay(date)
  : `${formatEasternDay(date)}, ${formatEasternTime(date)}`);

/**
 * The dates an entrant needs, ready to show or copy. Dates that are missing or invalid are
 * left out.
 *
 * @param {Object} schedule - datetime-local values or timestamps for submissionEnd,
 *   voteStart and voteEnd.
 * @returns {{ label: string, text: string, localText: string|null }[]} The text is in Eastern
 *   time. localText is in the browser's time zone, or null if that reads the same.
 */
const getContestDates = (schedule) => {
  const submissionEnd = toDateOrNull(schedule.submissionEnd);
  const voteStart = toDateOrNull(schedule.voteStart);
  const voteEnd = toDateOrNull(schedule.voteEnd);

  const dates = [];
  if (submissionEnd) {
    const closing = getClosing(submissionEnd);
    dates.push({
      label: 'Submission deadline',
      text: formatClosing(closing),
      localText: isLocalTimeEastern(closing)
        ? null
        : formatLocalDateTime(closing),
    });
  }
  if (voteStart && voteEnd) {
    const closing = getClosing(voteEnd);
    dates.push({
      label: 'Voting',
      text: `${formatOpening(voteStart)} through ${formatClosing(closing)}`,
      localText:
        isLocalTimeEastern(voteStart) && isLocalTimeEastern(closing)
          ? null
          : `${formatLocalDateTime(voteStart)} through ${formatLocalDateTime(
            closing,
          )}`,
    });
  }
  return dates;
};

export default getContestDates;
