import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import differenceInMinutes from 'date-fns/differenceInMinutes';
import isBefore from 'date-fns/isBefore';
import { useState } from 'react';

import { toDateOrNull } from '../../../common/contestDates';
import { postData } from '../../../data/api';
import useSwrModBestOfYear from '../../../data/useSwrModBestOfYear';
import useSwrMutation from '../../../data/useSwrMutation';
import ConfirmDialog from '../contests/ConfirmDialog';
import FormStatusAlert from '../contests/FormStatusAlert';
import PromptField from '../contests/PromptField';
import ScheduleFields from '../contests/ScheduleFields';
import {
  getScheduleErrors,
  toDatetimeLocalValue,
  toIsoString,
} from '../contests/contestFormUtils';

const PATH = '/mod/bestOfYear';

// A voting window this short or shorter gets a warning, but can still be started.
const SHORT_WINDOW_DAYS = 3;

// Best of Year has no submission window.
const VOTE_FIELDS = ['voteStart', 'voteEnd'];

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
 * defaults. Starting needs a regular contest for every month this year, all certified, since
 * a missing or uncertified contest's finishers aren't candidates yet.
 */
function StartForm() {
  const { data } = useSwrModBestOfYear();
  const {
    candidates = [],
    defaults,
    monthsWithoutContest = [],
    uncertifiedContests = [],
    year,
  } = data;
  const isYearReady = !monthsWithoutContest.length && !uncertifiedContests.length;

  const [prompt, setPrompt] = useState(defaults.prompt);
  const [schedule, setSchedule] = useState({
    voteStart: toDatetimeLocalValue(defaults.voteStart),
    voteEnd: toDatetimeLocalValue(defaults.voteEnd),
  });
  const { voteStart, voteEnd } = schedule;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [status, setStatus] = useState(null);

  const { isMutating, trigger } = useSwrMutation(PATH, postData);

  const voteDates = {
    voteStart: toDateOrNull(voteStart),
    voteEnd: toDateOrNull(voteEnd),
  };
  const voteErrors = getVoteScheduleErrors(voteDates, data);
  const shortWindowWarning = voteDates.voteStart
    && voteDates.voteEnd
    && !voteErrors.voteEnd
    && differenceInMinutes(voteDates.voteEnd, voteDates.voteStart)
      <= SHORT_WINDOW_DAYS * 24 * 60 && (
      <Alert severity="warning">{`Voting is open for ${SHORT_WINDOW_DAYS} days or less.`}</Alert>
  );

  const getStartError = () => {
    if (!isYearReady) {
      return 'Every month this year needs a certified contest first.';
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
      {!isYearReady && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <AlertTitle>
            {`Every month of ${year} needs a certified contest before starting`}
          </AlertTitle>
          {monthsWithoutContest.length > 0 && (
            <div>{`No contest yet: ${monthsWithoutContest.join(', ')}`}</div>
          )}
          {uncertifiedContests.length > 0 && (
            <div>
              {`Still to certify: ${uncertifiedContests
                .map(({ name }) => name)
                .join(', ')}`}
            </div>
          )}
        </Alert>
      )}
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Typography component="h2" variant="h6" gutterBottom>
          {`Start ${defaults.name}`}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          The Best of Year contest is comprised of the top 3 flags of each month
          and the best flag from every person in the top 30.
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <PromptField
            duplicateContentWarnings={[]}
            onChange={setPrompt}
            showRulesLink={false}
            value={prompt}
          />
          <ScheduleFields
            errors={voteErrors}
            fields={VOTE_FIELDS}
            onChange={(field, value) => setSchedule((current) => ({ ...current, [field]: value }))}
            values={schedule}
          />
          {shortWindowWarning}
          <FormStatusAlert status={status} />
          <Box>
            <Button
              variant="contained"
              onClick={handleStart}
              disabled={isMutating || !isYearReady || !candidates.length}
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
