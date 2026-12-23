/**
 * Prompt for contest submission
 */
import PropTypes from 'prop-types';
import { Outlet } from 'react-router-dom';

import { getContestDates } from '../../common/contestDates';
import {
  ContestDates,
  ContestRulesLink,
  FormattedContent,
} from '../../components';

function SubmissionPrompt({ prompt, schedule }) {
  if (!prompt) {
    return null;
  }
  return (
    <>
      <FormattedContent content={prompt} isMarkdown />
      <ContestDates dates={getContestDates(schedule)} />
      <ContestRulesLink />
      <Outlet />
    </>
  );
}

export default SubmissionPrompt;

SubmissionPrompt.propTypes = {
  prompt: PropTypes.string,
  schedule: PropTypes.shape({
    submissionEnd: PropTypes.string,
    voteEnd: PropTypes.string,
    voteStart: PropTypes.string,
  }).isRequired,
};

SubmissionPrompt.defaultProps = {
  prompt: '',
};
