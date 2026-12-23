import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';

import getContestDates from '../../../common/contestDates';
import snackbarTypes from '../../../common/snackbarTypes';
import useCopyListForReddit from '../../../common/useCopyListForReddit';
import {
  ContestDates,
  ContestRulesLink,
  FormattedContent,
} from '../../../components';

/**
 * The contest prompt, with a preview of how the submission page will show it.
 */
function PromptField({
  duplicateContentWarnings,
  onChange,
  schedule,
  showRulesLink,
  value,
}) {
  const copyListForReddit = useCopyListForReddit();
  const dates = schedule ? getContestDates(schedule) : [];

  // For the Reddit announcement, so its dates match the site's.
  const copyDates = () => copyListForReddit(dates, {
    success: snackbarTypes.COPY_CONTEST_DATES_SUCCESS,
    error: snackbarTypes.COPY_CONTEST_DATES_ERROR,
  });

  return (
    <Box>
      <TextField
        required
        label="Prompt"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        multiline
        rows={12}
        placeholder="Enter contest prompt or theme..."
        helperText="Supports Reddit markdown."
        fullWidth
      />
      {duplicateContentWarnings.length > 0 && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          {`This prompt appears to contain ${duplicateContentWarnings.join(
            ' and ',
          )}. `}
          The submission page already shows this below the prompt (see the
          preview), so consider removing it so it doesn&apos;t show up twice.
        </Alert>
      )}
      {value.trim() && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
            Preview
          </Typography>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <FormattedContent content={value} isMarkdown />
            <ContestDates dates={dates} />
            {showRulesLink && <ContestRulesLink />}
          </Paper>
          {dates.length > 0 && (
            <Button
              variant="contained"
              color="secondary"
              size="small"
              onClick={copyDates}
              sx={{ mt: 1 }}
            >
              Copy dates for Reddit
            </Button>
          )}
        </Box>
      )}
    </Box>
  );
}

PromptField.propTypes = {
  // From getDuplicateContentWarnings, which the form also needs on submit.
  duplicateContentWarnings: PropTypes.arrayOf(PropTypes.string).isRequired,
  onChange: PropTypes.func.isRequired,
  // The contest's schedule values. Left out for contests without a submission page, where the
  // dates aren't shown.
  schedule: PropTypes.shape({
    submissionEnd: PropTypes.string,
    voteEnd: PropTypes.string,
    voteStart: PropTypes.string,
  }),
  // Off for contests without submissions, where the rules don't apply.
  showRulesLink: PropTypes.bool,
  value: PropTypes.string.isRequired,
};

PromptField.defaultProps = {
  schedule: null,
  showRulesLink: true,
};

export default PromptField;
