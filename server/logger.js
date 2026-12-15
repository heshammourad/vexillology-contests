/**
 * Output logs to Node.js console
 */

const winston = require('winston');

const { LOG_LEVEL } = require('./env');

const { format } = winston;

// Heroku splits a very long log line into several, and then no part is a JSON record that log
// search and alerts can read. Errors that carry a whole HTML page (e.g. Reddit's block page) did
// that, and used up the day's log allowance, so cap messages well below that size.
const MAX_MESSAGE_LENGTH = 1000;

const truncateMessage = format((info) => {
  const { message } = info;
  if (typeof message === 'string' && message.length > MAX_MESSAGE_LENGTH) {
    const dropped = message.length - MAX_MESSAGE_LENGTH;
    Object.assign(info, {
      message: `${message.slice(
        0,
        MAX_MESSAGE_LENGTH,
      )}… [${dropped} characters truncated]`,
    });
  }
  return info;
});

const createLogger = (
  label,
  { handleExceptions = false, handleRejections = false } = {},
) => winston.loggers.add(label, {
  level: LOG_LEVEL,
  format: format.combine(
    truncateMessage(),
    format.label({ label }),
    format.json(),
  ),
  transports: [
    new winston.transports.Console({ handleExceptions, handleRejections }),
  ],
  exitOnError: false,
});

module.exports = { createLogger };
