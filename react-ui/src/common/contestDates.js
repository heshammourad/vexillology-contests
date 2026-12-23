/**
 * Describes a contest's schedule in words, always in the time zone contests run on.
 */

import subMinutes from 'date-fns/subMinutes';

// Contest announcements name days in this time zone, and the default schedule's boundaries
// are midnight here (see server/contestSchedule.js).
const SCHEDULE_TIME_ZONE = 'America/New_York';
const easternDay = new Intl.DateTimeFormat('en-US', {
  timeZone: SCHEDULE_TIME_ZONE,
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});
const easternTime = new Intl.DateTimeFormat('en-US', {
  timeZone: SCHEDULE_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
});
const easternHourMinute = new Intl.DateTimeFormat('en-US', {
  timeZone: SCHEDULE_TIME_ZONE,
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
});

// A datetime-local value or server timestamp as a Date, or null if it's empty or invalid. A
// datetime-local value has no offset, so it's read as local time.
export const toDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

export const isEasternMidnight = (date) => easternHourMinute.format(date) === '00:00';

export const formatEasternDay = (date) => easternDay.format(date);

export const formatEasternTime = (date) => `${easternTime.format(date)} ET`;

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
export const getContestDates = (schedule) => {
  const submissionEnd = toDate(schedule.submissionEnd);
  const voteStart = toDate(schedule.voteStart);
  const voteEnd = toDate(schedule.voteEnd);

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

/**
 * @param {Object} schedule - See getContestDates.
 * @returns {string} The dates as a Markdown list, for a Reddit announcement.
 */
export const getContestDatesMarkdown = (schedule) => getContestDates(schedule)
  .map(({ label, text }) => `- **${label}**: ${text}`)
  .join('\n');
