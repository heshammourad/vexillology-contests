import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';
import { Link as RouterLink } from 'react-router-dom';

import { FormattedContent } from '../../../components';
import { getScheduleHint } from '../contests/contestFormUtils';

/**
 * The read-only view of this year's Best of Year contest once it's been started: a link to
 * it, its vote times, entry count and prompt, with a button to edit it until its results are
 * certified. Its vote times are always set, since the server won't start it without them.
 */
function StartedContest({ contest, isRefreshing, onEdit }) {
  const {
    entryCount, id, name, prompt, resultsCertified, voteEnd, voteStart,
  } = contest;
  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
      <Typography component="h2" variant="h6" gutterBottom>
        <Link component={RouterLink} to={`/contests/${id}`}>
          {name}
        </Link>
        {' has been started'}
      </Typography>
      <Typography>
        {`Voting: ${getScheduleHint('voteStart', voteStart)}`}
      </Typography>
      <Typography>{getScheduleHint('voteEnd', voteEnd)}</Typography>
      <Typography sx={{ mb: 2 }}>{`Entries: ${entryCount}`}</Typography>
      {prompt && <FormattedContent content={prompt} isMarkdown />}
      {!resultsCertified && (
        <Button
          variant="contained"
          color="secondary"
          onClick={onEdit}
          disabled={isRefreshing}
          sx={{ mt: 2 }}
        >
          Edit
        </Button>
      )}
    </Paper>
  );
}

StartedContest.propTypes = {
  contest: PropTypes.shape({
    entryCount: PropTypes.number,
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
    prompt: PropTypes.string,
    resultsCertified: PropTypes.bool,
    voteEnd: PropTypes.string,
    voteStart: PropTypes.string,
  }).isRequired,
  // Keeps an edit from starting with values from before an earlier save.
  isRefreshing: PropTypes.bool.isRequired,
  onEdit: PropTypes.func.isRequired,
};

export default StartedContest;
