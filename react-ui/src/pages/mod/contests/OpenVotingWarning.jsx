import Alert from '@mui/material/Alert';
import PropTypes from 'prop-types';

import { getOpenVotingWarning } from './contestFormUtils';

/**
 * Warns when saving a contest's edited schedule would close or pause voting that's open now.
 * It's only a warning, since a moderator may mean to do it.
 */
function OpenVotingWarning({ savedSchedule, schedule }) {
  const warning = getOpenVotingWarning(savedSchedule, schedule);
  return warning && <Alert severity="warning">{warning}</Alert>;
}

const timePropType = PropTypes.oneOfType([
  PropTypes.string,
  PropTypes.instanceOf(Date),
]);
const schedulePropType = PropTypes.shape({
  voteEnd: timePropType,
  voteStart: timePropType,
});

OpenVotingWarning.propTypes = {
  // The contest as it's saved. Null or empty for a new contest.
  savedSchedule: schedulePropType,
  // The form's current values.
  schedule: schedulePropType.isRequired,
};

OpenVotingWarning.defaultProps = {
  savedSchedule: null,
};

export default OpenVotingWarning;
