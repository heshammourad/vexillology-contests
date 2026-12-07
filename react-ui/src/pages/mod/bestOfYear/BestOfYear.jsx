import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';

import { ProtectedRoute } from '../../../components';
import useSwrModBestOfYear from '../../../data/useSwrModBestOfYear';

import CandidatesTable from './CandidatesTable';
import StartForm from './StartForm';
import StartedContest from './StartedContest';

/**
 * Previews this year's Best of Year candidates and starts the year-end contest
 * (/mod/bestOfYear). Once started, it's read-only.
 */
function BestOfYear() {
  const { data, error, isLoading } = useSwrModBestOfYear();
  const {
    candidates = [], contest, defaults, year,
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
        {contest ? <StartedContest contest={contest} /> : <StartForm />}
        <Typography component="h2" variant="h6" gutterBottom>
          {`Candidates (${candidates.length})`}
        </Typography>
        <CandidatesTable candidates={candidates} showInContest={!!contest} />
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
