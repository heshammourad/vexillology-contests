import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import PropTypes from 'prop-types';

const formatEntries = (entries) => entries.map(({ entryName, user }) => `${entryName} (u/${user})`).join(', ');

/**
 * Warns when the started contest's entries no longer match this year's candidates, which
 * happens if results change after it was started. Shows nothing while they match.
 */
function EntryMismatchAlert({ candidates, nonCandidateEntries }) {
  const missingCandidates = candidates.filter(({ inContest }) => !inContest);
  if (!missingCandidates.length && !nonCandidateEntries.length) {
    return null;
  }
  return (
    <Alert severity="warning" sx={{ mb: 2 }}>
      <AlertTitle>
        The contest&apos;s entries don&apos;t match the current candidates
      </AlertTitle>
      {missingCandidates.length > 0 && (
        <div>
          {`Qualify but aren't in the contest: ${formatEntries(
            missingCandidates,
          )}`}
        </div>
      )}
      {nonCandidateEntries.length > 0 && (
        <div>
          {`In the contest but no longer qualify: ${formatEntries(
            nonCandidateEntries,
          )}`}
        </div>
      )}
    </Alert>
  );
}

EntryMismatchAlert.propTypes = {
  candidates: PropTypes.arrayOf(
    PropTypes.shape({
      entryName: PropTypes.string,
      inContest: PropTypes.bool,
      user: PropTypes.string,
    }),
  ).isRequired,
  nonCandidateEntries: PropTypes.arrayOf(
    PropTypes.shape({
      entryName: PropTypes.string,
      user: PropTypes.string,
    }),
  ).isRequired,
};

export default EntryMismatchAlert;
