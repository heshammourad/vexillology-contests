/**
 * Prompt for contest submission
 */
import PropTypes from 'prop-types';
import { Outlet } from 'react-router-dom';

import {
  ContestDates,
  ContestRulesLink,
  FormattedContent,
} from '../../components';

function SubmissionPrompt({
  prompt, submissionEnd, voteEnd, voteStart,
}) {
  if (!prompt) {
    return null;
  }
  return (
    <>
      <FormattedContent content={prompt} isMarkdown />
      <ContestDates {...{ submissionEnd, voteEnd, voteStart }} />
      <ContestRulesLink />
      <Outlet />
    </>
  );
}

export default SubmissionPrompt;

SubmissionPrompt.propTypes = {
  prompt: PropTypes.string,
  submissionEnd: PropTypes.string,
  voteEnd: PropTypes.string,
  voteStart: PropTypes.string,
};

SubmissionPrompt.defaultProps = {
  prompt: '',
  submissionEnd: null,
  voteEnd: null,
  voteStart: null,
};
