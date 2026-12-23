import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import PropTypes from 'prop-types';

import MismatchedEntries from './MismatchedEntries';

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
      <MismatchedEntries
        entries={missingCandidates}
        label="Qualify but aren't in the contest"
      />
      <MismatchedEntries
        entries={nonCandidateEntries}
        label="In the contest but no longer qualify"
      />
    </Alert>
  );
}

EntryMismatchAlert.propTypes = {
  candidates: PropTypes.arrayOf(
    PropTypes.shape({
      entryId: PropTypes.string.isRequired,
      entryName: PropTypes.string,
      inContest: PropTypes.bool,
      user: PropTypes.string,
    }),
  ).isRequired,
  nonCandidateEntries: PropTypes.arrayOf(
    PropTypes.shape({
      entryId: PropTypes.string.isRequired,
      entryName: PropTypes.string,
      user: PropTypes.string,
    }),
  ).isRequired,
};

export default EntryMismatchAlert;
