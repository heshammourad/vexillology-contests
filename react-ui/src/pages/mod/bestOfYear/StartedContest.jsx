import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';
import { Link as RouterLink } from 'react-router-dom';

import { FormattedContent } from '../../../components';

const localTime = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'full',
  timeStyle: 'short',
});

function StartedContest({ contest }) {
  const {
    entryCount, id, name, prompt, voteEnd, voteStart,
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
        {`Voting opens: ${localTime.format(
          new Date(voteStart),
        )}`}
      </Typography>
      <Typography>
        {`Voting closes: ${localTime.format(
          new Date(voteEnd),
        )}`}
      </Typography>
      <Typography sx={{ mb: 2 }}>{`Entries: ${entryCount}`}</Typography>
      {prompt && <FormattedContent content={prompt} isMarkdown />}
    </Paper>
  );
}

StartedContest.propTypes = {
  contest: PropTypes.shape({
    entryCount: PropTypes.number,
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
    prompt: PropTypes.string,
    voteEnd: PropTypes.string,
    voteStart: PropTypes.string,
  }).isRequired,
};

export default StartedContest;
