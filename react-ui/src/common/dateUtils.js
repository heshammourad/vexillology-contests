/**
 * General date helpers: formatting in Eastern time, and converting to and from the values
 * datetime-local inputs use.
 */

import format from 'date-fns/format';
import parseISO from 'date-fns/parseISO';

// The value format of a datetime-local input.
const DATETIME_LOCAL_FORMAT = "yyyy-MM-dd'T'HH:mm";

// Contest announcements name days in this time zone, and the default schedule's boundaries
// are midnight here (see server/contestSchedule.js).
const EASTERN_TIME_ZONE = 'America/New_York';
const easternDay = new Intl.DateTimeFormat('en-US', {
  timeZone: EASTERN_TIME_ZONE,
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});
const easternTime = new Intl.DateTimeFormat('en-US', {
  timeZone: EASTERN_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
});
const easternHourMinute = new Intl.DateTimeFormat('en-US', {
  timeZone: EASTERN_TIME_ZONE,
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
});

export const isEasternMidnight = (date) => easternHourMinute.format(date) === '00:00';

export const formatEasternDay = (date) => easternDay.format(date);

export const formatEasternTime = (date) => `${easternTime.format(date)} ET`;

// A datetime-local value or server timestamp as a Date, or null if it's empty or invalid. A
// datetime-local value has no offset, so it's read as local time.
export const toDateOrNull = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

// Converts a server timestamp into the browser-local value a datetime-local input expects.
export const toDatetimeLocalValue = (timestamp) => (timestamp ? format(new Date(timestamp), DATETIME_LOCAL_FORMAT) : '');

// Inverse of toDatetimeLocalValue. A datetime-local value has no timezone, so sending it as-is
// would let the database reinterpret it in its own timezone; an ISO string keeps what the
// moderator sees as what gets stored.
export const toIsoString = (datetimeLocalValue) => (datetimeLocalValue ? parseISO(datetimeLocalValue).toISOString() : '');
