import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import differenceInMinutes from 'date-fns/differenceInMinutes';
import isFuture from 'date-fns/isFuture';
import PropTypes from 'prop-types';
import { useState } from 'react';

import {
  toDateOrNull,
  toDatetimeLocalValue,
  toIsoString,
} from '../../../common/dateUtils';
import { SpinnerButton } from '../../../components';
import { postData, putDataWithResponse } from '../../../data/api';
import useSwrModBestOfYear from '../../../data/useSwrModBestOfYear';
import useSwrMutation from '../../../data/useSwrMutation';
import ConfirmDialog from '../contests/ConfirmDialog';
import FormStatusAlert from '../contests/FormStatusAlert';
import OpenVotingWarning from '../contests/OpenVotingWarning';
import PromptField from '../contests/PromptField';
import ScheduleFields from '../contests/ScheduleFields';
import { getScheduleErrors } from '../contests/contestFormUtils';

const PATH = '/mod/bestOfYear';

// A voting window this short or shorter gets a warning, but can still be started.
const SHORT_WINDOW_DAYS = 3;

/**
 * The form that starts this year's Best of Year contest, prefilled from the server's
 * defaults, or edits it once it's been started. Starting needs a regular contest for every
 * month this year, all certified, since a missing or uncertified contest's finishers aren't
 * candidates yet. A new contest's voting opens immediately unless the moderator schedules it.
 */
function BestOfYearForm({ contest, onClose }) {
  const { data } = useSwrModBestOfYear();
  const {
    candidates = [],
    defaults,
    monthsWithoutContest = [],
    uncertifiedContests = [],
    year,
  } = data;
  const isEditing = !!contest;
  const isYearReady = !monthsWithoutContest.length && !uncertifiedContests.length;
  const canStart = isYearReady && candidates.length > 0;

  // Whether the saved contest's voting has opened, even if it's closed since.
  const hasVotingOpened = isEditing && !isFuture(new Date(contest.voteStart));

  const [prompt, setPrompt] = useState(
    (isEditing ? contest.prompt : defaults.prompt) || '',
  );
  const [opensNow, setOpensNow] = useState(!isEditing);
  const [schedule, setSchedule] = useState({
    voteStart: toDatetimeLocalValue(contest?.voteStart),
    voteEnd: toDatetimeLocalValue((contest || defaults).voteEnd),
  });
  const { voteStart, voteEnd } = schedule;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [status, setStatus] = useState(null);

  const { isMutating, trigger } = useSwrMutation(
    PATH,
    isEditing ? putDataWithResponse : postData,
  );

  const voteDates = {
    voteStart: opensNow ? new Date() : toDateOrNull(voteStart),
    voteEnd: toDateOrNull(voteEnd),
  };
  // The server's checks, so the moderator sees problems before saving.
  const voteErrors = getScheduleErrors(voteDates, data);
  if (
    !hasVotingOpened
    && voteDates.voteEnd
    && !isFuture(voteDates.voteEnd)
    && !voteErrors.voteEnd
  ) {
    voteErrors.voteEnd = "Can't be in the past.";
  }

  // A vote start in the past opens voting immediately, just like the checkbox. The moderator
  // may have meant to schedule it, so that gets a warning.
  const isVoteStartPast = !hasVotingOpened
    && !opensNow
    && !!voteDates.voteStart
    && !isFuture(voteDates.voteStart);
  const opensImmediately = opensNow || isVoteStartPast;
  const pastVoteStartWarning = isVoteStartPast && !voteErrors.voteStart && (
    <Alert severity="warning">
      {`The vote start is in the past and voting will open immediately once ${
        isEditing ? 'the changes are saved' : 'the contest is started'
      }.`}
    </Alert>
  );
  const votingOpensAt = opensImmediately ? new Date() : voteDates.voteStart;
  const shortWindowWarning = votingOpensAt
    && voteDates.voteEnd
    && !voteErrors.voteEnd
    && differenceInMinutes(voteDates.voteEnd, votingOpensAt)
      <= SHORT_WINDOW_DAYS * 24 * 60 && (
      <Alert severity="warning">{`Voting is open for ${SHORT_WINDOW_DAYS} days or less.`}</Alert>
  );

  const getSubmitError = () => {
    if (!prompt.trim() || !voteDates.voteStart || !voteDates.voteEnd) {
      return 'Please fill out all required fields.';
    }
    if (Object.keys(voteErrors).length) {
      return 'Please fix the highlighted vote times.';
    }
    return null;
  };

  const saveContest = async () => {
    try {
      await trigger({
        prompt: prompt.trim(),
        // Without a vote start, the server opens voting immediately.
        ...(!opensNow && { voteStart: toIsoString(voteStart) }),
        voteEnd: toIsoString(voteEnd),
      });
      setConfirmOpen(false);
      onClose();
    } catch (err) {
      setConfirmOpen(false);
      setStatus({
        severity: 'error',
        text:
          err?.response?.data || err?.message || 'Failed to save the contest.',
      });
    }
  };

  const handleSubmit = () => {
    const submitError = getSubmitError();
    if (submitError) {
      setStatus({ severity: 'error', text: submitError });
      return;
    }
    setStatus(null);
    if (isEditing) {
      saveContest();
    } else {
      setConfirmOpen(true);
    }
  };

  return (
    <>
      {!isEditing && !isYearReady && (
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
          {`${isEditing ? 'Edit' : 'Start'} ${defaults.name}`}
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
          {!hasVotingOpened && (
            <FormControlLabel
              control={(
                <Checkbox
                  checked={opensNow}
                  onChange={(e) => setOpensNow(e.target.checked)}
                />
              )}
              label="Open voting immediately"
            />
          )}
          <ScheduleFields
            errors={voteErrors}
            fields={opensNow ? ['voteEnd'] : ['voteStart', 'voteEnd']}
            onChange={(field, value) => setSchedule((current) => ({ ...current, [field]: value }))}
            values={schedule}
          />
          <OpenVotingWarning savedSchedule={contest} schedule={voteDates} />
          {pastVoteStartWarning}
          {shortWindowWarning}
          <FormStatusAlert status={status} />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <SpinnerButton
              color="primary"
              disabled={!isEditing && !canStart}
              onClick={handleSubmit}
              submitting={isMutating}
              variant="contained"
            >
              {isEditing ? 'Save Changes' : 'Start contest'}
            </SpinnerButton>
            {isEditing && (
              <Button onClick={onClose} disabled={isMutating}>
                Cancel
              </Button>
            )}
          </Box>
        </Box>
      </Paper>
      <ConfirmDialog
        busy={isMutating}
        confirmLabel="Start"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={saveContest}
        open={confirmOpen}
        title={`Start ${defaults.name}?`}
      >
        <Typography gutterBottom>
          {`This creates ${defaults.id} with the ${
            candidates.length
          } candidates. It shows on the contests page straight away${
            opensImmediately ? ', and voting opens immediately' : ''
          }. You can still edit the prompt and vote times afterwards.`}
        </Typography>
        {pastVoteStartWarning}
        {shortWindowWarning}
      </ConfirmDialog>
    </>
  );
}

BestOfYearForm.propTypes = {
  // The contest to edit. Left out to start a new one.
  contest: PropTypes.shape({
    prompt: PropTypes.string,
    voteEnd: PropTypes.string,
    voteStart: PropTypes.string,
  }),
  // Called once the contest is saved, or the edit is canceled.
  onClose: PropTypes.func.isRequired,
};

BestOfYearForm.defaultProps = {
  contest: null,
};

export default BestOfYearForm;
