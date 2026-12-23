import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';

import { getContestDates } from '../common/contestDates';

/**
 * The submission deadline and voting window shown under a contest prompt, generated from the
 * contest's schedule so they can't disagree with it.
 */
function ContestDates({ submissionEnd, voteEnd, voteStart }) {
  const dates = getContestDates({ submissionEnd, voteEnd, voteStart });
  if (!dates.length) {
    return null;
  }
  return (
    <Box sx={{ my: 2 }}>
      {dates.map(({ label, text }) => (
        <Typography key={label}>
          <strong>{label}</strong>
          {`: ${text}`}
        </Typography>
      ))}
    </Box>
  );
}

ContestDates.propTypes = {
  submissionEnd: PropTypes.string,
  voteEnd: PropTypes.string,
  voteStart: PropTypes.string,
};

ContestDates.defaultProps = {
  submissionEnd: null,
  voteEnd: null,
  voteStart: null,
};

export default ContestDates;
