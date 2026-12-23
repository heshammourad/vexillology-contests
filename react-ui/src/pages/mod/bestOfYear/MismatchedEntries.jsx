import Box from '@mui/material/Box';
import PropTypes from 'prop-types';

/**
 * One group of entries in EntryMismatchAlert, as a labeled list. Shows nothing without entries.
 */
function MismatchedEntries({ entries, label }) {
  if (!entries.length) {
    return null;
  }
  return (
    <>
      <div>{`${label}:`}</div>
      <Box component="ul" sx={{ mt: 0, mb: 1, pl: 3 }}>
        {entries.map(({ entryId, entryName, user }) => (
          <li key={entryId}>{`${entryName} (u/${user})`}</li>
        ))}
      </Box>
    </>
  );
}

MismatchedEntries.propTypes = {
  entries: PropTypes.arrayOf(
    PropTypes.shape({
      entryId: PropTypes.string.isRequired,
      entryName: PropTypes.string,
      user: PropTypes.string,
    }),
  ).isRequired,
  label: PropTypes.string.isRequired,
};

export default MismatchedEntries;
