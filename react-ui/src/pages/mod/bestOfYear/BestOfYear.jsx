import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import differenceInMinutes from 'date-fns/differenceInMinutes';
import isBefore from 'date-fns/isBefore';
import isValid from 'date-fns/isValid';
import parseISO from 'date-fns/parseISO';
import { useEffect, useState } from 'react';

import { ProtectedRoute } from '../../../components';
import { postData } from '../../../data/api';
import useSwrModBestOfYear from '../../../data/useSwrModBestOfYear';
import useSwrMutation from '../../../data/useSwrMutation';
import ConfirmDialog from '../contests/ConfirmDialog';
import DateTimeField from '../contests/DateTimeField';
import FormStatusAlert from '../contests/FormStatusAlert';
import PromptField from '../contests/PromptField';
import {
  getScheduleErrors,
  toDatetimeLocalValue,
  toIsoString,
} from '../contests/contestFormUtils';

import CandidatesTable from './CandidatesTable';
import StartedContest from './StartedContest';

const PATH = '/mod/bestOfYear';

// A voting window this short or shorter gets a warning, but can still be started.
const SHORT_WINDOW_MINUTES = 3 * 24 * 60;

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

const toDate = (datetimeLocalValue) => {
  const date = datetimeLocalValue ? parseISO(datetimeLocalValue) : null;
  return date && isValid(date) ? date : null;
};

const getHint = (value) => {
  const date = toDate(value);
  return date ? pacificTime.format(date) : null;
};

/**
 * Checks the vote window the way the server does, so the moderator sees problems before
 * starting. Manage Contests' getScheduleErrors checks the vote end (after vote start, and not
 * after the next contest's submissions open). With no submission window, it doesn't check the
 * vote start, so the Best-of-Year-only checks on it are here.
 *
 * @param {{ voteStart: Date|null, voteEnd: Date|null }} voteDates
 * @param {Object} data - The /mod/bestOfYear response, with the neighbouring contests.
 * @returns {Object} A map of field name to error message.
 */
const getVoteErrors = (voteDates, data) => {
  const { voteStart } = voteDates;
  const errors = getScheduleErrors(voteDates, data);
  const previousVoteEnd = data.previousContestVoteEnd && new Date(data.previousContestVoteEnd);

  if (voteStart && isBefore(voteStart, new Date())) {
    errors.voteStart = "Can't be in the past.";
  } else if (
    voteStart
    && previousVoteEnd
    && isBefore(voteStart, previousVoteEnd)
  ) {
    errors.voteStart = `Can't be before "${data.previousContestName}"'s voting window ends.`;
  }
  return errors;
};

/**
 * Previews this year's Best of Year candidates and starts the year-end contest
 * (/mod/bestOfYear). Starting needs every regular contest this year to be certified, since
 * an uncertified contest's finishers aren't candidates yet. Once started, it's read-only.
 */
function BestOfYear() {
  const { data, error, isLoading } = useSwrModBestOfYear();
  const {
    candidates = [],
    contest,
    defaults,
    uncertifiedContests = [],
    year,
  } = data;

  const [prompt, setPrompt] = useState('');
  const [voteStart, setVoteStart] = useState('');
  const [voteEnd, setVoteEnd] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [status, setStatus] = useState(null);

  const { isMutating, trigger } = useSwrMutation(PATH, postData);

  useEffect(() => {
    if (defaults && !loaded) {
      setPrompt(defaults.prompt);
      setVoteStart(toDatetimeLocalValue(defaults.voteStart));
      setVoteEnd(toDatetimeLocalValue(defaults.voteEnd));
      setLoaded(true);
    }
  }, [defaults, loaded]);

  const voteDates = { voteStart: toDate(voteStart), voteEnd: toDate(voteEnd) };
  const voteErrors = getVoteErrors(voteDates, data);
  const isShortWindow = voteDates.voteStart
    && voteDates.voteEnd
    && !voteErrors.voteEnd
    && differenceInMinutes(voteDates.voteEnd, voteDates.voteStart)
      <= SHORT_WINDOW_MINUTES;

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

  const renderBody = () => {
    if (isLoading) {
      return <CircularProgress />;
    }
    if (error || !defaults) {
      return <Alert severity="error">Failed to load Best of Year.</Alert>;
    }
    return (
      <>
        {contest ? (
          <StartedContest contest={contest} />
        ) : (
          <>
            {uncertifiedContests.length > 0 && (
              <Alert severity="warning" sx={{ mb: 3 }}>
                <AlertTitle>
                  {`Certify every ${year} contest before starting`}
                </AlertTitle>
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
                      hint={getHint(voteStart)}
                    />
                  </Box>
                  <Box sx={{ flex: '1 1 250px' }}>
                    <DateTimeField
                      label="Vote end"
                      value={voteEnd}
                      onChange={setVoteEnd}
                      error={voteErrors.voteEnd}
                      hint={getHint(voteEnd)}
                    />
                  </Box>
                </Box>
                {isShortWindow && (
                  <Alert severity="warning">
                    Voting is open for 3 days or less.
                  </Alert>
                )}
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
          </>
        )}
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
      {defaults && (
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
          {isShortWindow && (
            <Alert severity="warning">Voting is open for 3 days or less.</Alert>
          )}
        </ConfirmDialog>
      )}
    </ProtectedRoute>
  );
}

export default BestOfYear;
