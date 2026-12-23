import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';

/**
 * The submission deadline and voting window shown under a contest prompt, generated from the
 * contest's schedule so they can't disagree with it. Each also shows in the visitor's own
 * time, unless that's the same.
 */
function ContestDates({ dates }) {
  if (!dates.length) {
    return null;
  }
  return (
    <Box sx={{ my: 2 }}>
      {dates.map(({ label, localText, text }) => (
        <Box key={label} sx={{ mb: 1 }}>
          <Typography>
            <strong>{label}</strong>
            {`: ${text}`}
          </Typography>
          {localText && (
            <Typography variant="body2" color="text.secondary">
              {`Your time: ${localText}`}
            </Typography>
          )}
        </Box>
      ))}
    </Box>
  );
}

ContestDates.propTypes = {
  // From getContestDates.
  dates: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      localText: PropTypes.string,
      text: PropTypes.string.isRequired,
    }),
  ).isRequired,
};

export default ContestDates;
