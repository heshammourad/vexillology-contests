import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import differenceInMinutes from 'date-fns/differenceInMinutes';
import isBefore from 'date-fns/isBefore';
import { useState } from 'react';

import { postData } from '../../../data/api';
import useSwrModBestOfYear from '../../../data/useSwrModBestOfYear';
import useSwrMutation from '../../../data/useSwrMutation';
import ConfirmDialog from '../contests/ConfirmDialog';
import DateTimeField from '../contests/DateTimeField';
import FormStatusAlert from '../contests/FormStatusAlert';
import PromptField from '../contests/PromptField';
import {
  getScheduleErrors,
  toDate,
  toDatetimeLocalValue,
  toIsoString,
} from '../contests/contestFormUtils';

const PATH = '/mod/bestOfYear';

// A voting window this short or shorter gets a warning, but can still be started.
const SHORT_WINDOW_DAYS = 3;

// Best of Year has always opened and closed at 9 PM Pacific, so describe times there too.
const pacificTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

const getPacificTimeHint = (value) => {
  const date = toDate(value);
  return date ? pacificTime.format(date) : null;
};

/**
 * Checks the vote window the way the server does, so the moderator sees problems before
 * starting: Manage Contests' checks against the neighbouring contests, and that voting
 * doesn't start in the past.
 *
 * @param {{ voteStart: Date|null, voteEnd: Date|null }} voteDates
 * @param {Object} data - The /mod/bestOfYear response, with the neighbouring contests.
 * @returns {Object} A map of field name to error message.
 */
const getVoteScheduleErrors = (voteDates, data) => {
  const errors = getScheduleErrors(voteDates, data);
  if (voteDates.voteStart && isBefore(voteDates.voteStart, new Date())) {
    errors.voteStart = "Can't be in the past.";
  }
  return errors;
};

/**
 * The form that starts this year's Best of Year contest, prefilled from the server's
 * defaults. Starting needs every regular contest this year to be certified, since an
 * uncertified contest's finishers aren't candidates yet.
 */
function StartForm() {
  const { data } = useSwrModBestOfYear();
  const {
    candidates = [], defaults, uncertifiedContests = [], year,
  } = data;

  const [prompt, setPrompt] = useState(defaults.prompt);
  const [voteStart, setVoteStart] = useState(
    toDatetimeLocalValue(defaults.voteStart),
  );
  const [voteEnd, setVoteEnd] = useState(
    toDatetimeLocalValue(defaults.voteEnd),
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [status, setStatus] = useState(null);

  const { isMutating, trigger } = useSwrMutation(PATH, postData);

  const voteDates = { voteStart: toDate(voteStart), voteEnd: toDate(voteEnd) };
  const voteErrors = getVoteScheduleErrors(voteDates, data);
  const shortWindowWarning = voteDates.voteStart
    && voteDates.voteEnd
    && !voteErrors.voteEnd
    && differenceInMinutes(voteDates.voteEnd, voteDates.voteStart)
      <= SHORT_WINDOW_DAYS * 24 * 60 && (
      <Alert severity="warning">{`Voting is open for ${SHORT_WINDOW_DAYS} days or less.`}</Alert>
  );

  const getStartError = () => {
    if (uncertifiedContests.length) {
      return 'Certify every contest this year first.';
    }
    if (!candidates.length) {
      return 'There are no candidates yet.';
    }
    if (!prompt.trim() || !voteStart || !voteEnd) {
      return 'Please fill out all required fields.';
    }
    if (Object.keys(voteErrors).length) {
      return 'Please fix the highlighted vote times.';
    }
    return null;
  };

  const handleStart = () => {
    const startError = getStartError();
    if (startError) {
      setStatus({ severity: 'error', text: startError });
      return;
    }
    setStatus(null);
    setConfirmOpen(true);
  };

  const startContest = async () => {
    try {
      await trigger({
        prompt: prompt.trim(),
        voteStart: toIsoString(voteStart),
        voteEnd: toIsoString(voteEnd),
      });
      setConfirmOpen(false);
    } catch (err) {
      setConfirmOpen(false);
      setStatus({
        severity: 'error',
        text:
          err?.response?.data || err?.message || 'Failed to start the contest.',
      });
    }
  };

  return (
    <>
      {uncertifiedContests.length > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <AlertTitle>{`Certify every ${year} contest before starting`}</AlertTitle>
          Their finishers aren&apos;t candidates until their results are
          certified. Still to certify:
          {' '}
          {uncertifiedContests.map(({ name }) => name).join(', ')}
        </Alert>
      )}
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Typography component="h2" variant="h6" gutterBottom>
          {`Start ${defaults.name}`}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {`The contest is ${defaults.id}, with no submission window. Its entries are the candidates below, as they are when you start it.`}
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <PromptField
            duplicateLinkWarnings={[]}
            onChange={setPrompt}
            showRulesLink={false}
            value={prompt}
          />
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ flex: '1 1 250px' }}>
              <DateTimeField
                label="Vote start"
                value={voteStart}
                onChange={setVoteStart}
                error={voteErrors.voteStart}
                hint={getPacificTimeHint(voteStart)}
              />
            </Box>
            <Box sx={{ flex: '1 1 250px' }}>
              <DateTimeField
                label="Vote end"
                value={voteEnd}
                onChange={setVoteEnd}
                error={voteErrors.voteEnd}
                hint={getPacificTimeHint(voteEnd)}
              />
            </Box>
          </Box>
          {shortWindowWarning}
          <FormStatusAlert status={status} />
          <Box>
            <Button
              variant="contained"
              onClick={handleStart}
              disabled={
                isMutating
                || uncertifiedContests.length > 0
                || !candidates.length
              }
            >
              Start contest
            </Button>
          </Box>
        </Box>
      </Paper>
      <ConfirmDialog
        busy={isMutating}
        confirmLabel="Start"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={startContest}
        open={confirmOpen}
        title={`Start ${defaults.name}?`}
      >
        <Typography gutterBottom>
          {`This creates ${defaults.id} with the ${candidates.length} candidates. It shows on the contests page straight away, and can't be changed here afterwards.`}
        </Typography>
        {shortWindowWarning}
      </ConfirmDialog>
    </>
  );
}

export default StartForm;
