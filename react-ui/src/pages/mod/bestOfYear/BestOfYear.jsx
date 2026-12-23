import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { ProtectedRoute } from '../../../components';
import useSwrModBestOfYear from '../../../data/useSwrModBestOfYear';

import BestOfYearForm from './BestOfYearForm';
import CandidatesTable from './CandidatesTable';
import EntryMismatchAlert from './EntryMismatchAlert';
import StartedContest from './StartedContest';

/**
 * Previews this year's Best of Year candidates and starts the year-end contest
 * (/mod/bestOfYear). Once started, its prompt and vote times can be edited until it's certified.
 */
function BestOfYear() {
  const {
    data, error, isLoading, isValidating,
  } = useSwrModBestOfYear();
  const [isEditing, setIsEditing] = useState(false);
  const {
    candidates = [],
    contest,
    defaults,
    nonCandidateEntries = [],
    year,
  } = data;

  const renderBody = () => {
    if (isLoading) {
      return <CircularProgress />;
    }
    if (error || !defaults) {
      return <Alert severity="error">Failed to load Best of Year.</Alert>;
    }
    return (
      <>
        {contest && !isEditing ? (
          <StartedContest
            contest={contest}
            isRefreshing={isValidating}
            onEdit={() => setIsEditing(true)}
          />
        ) : (
          <BestOfYearForm
            contest={contest}
            onClose={() => setIsEditing(false)}
          />
        )}
        <Typography component="h2" variant="h6" gutterBottom>
          {`Candidates (${candidates.length})`}
        </Typography>
        {contest && (
          <EntryMismatchAlert
            candidates={candidates}
            nonCandidateEntries={nonCandidateEntries}
          />
        )}
        <CandidatesTable candidates={candidates} />
      </>
    );
  };

  return (
    <ProtectedRoute>
      <Box sx={{ maxWidth: 900, mx: 'auto', my: 3 }}>
        <Typography component="h1" variant="h5" sx={{ mb: 3 }}>
          {year ? `Best of ${year}` : 'Best of Year'}
        </Typography>
        {renderBody()}
      </Box>
    </ProtectedRoute>
  );
}

export default BestOfYear;
