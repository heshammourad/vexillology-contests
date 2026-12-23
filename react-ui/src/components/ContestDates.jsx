import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';

/**
 * The submission deadline and voting window shown under a contest prompt, generated from the
 * contest's schedule so they can't disagree with it.
 */
function ContestDates({ dates }) {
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
  // From getContestDates.
  dates: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      text: PropTypes.string.isRequired,
    }),
  ).isRequired,
};

export default ContestDates;
