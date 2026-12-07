import Box from '@mui/material/Box';
import PropTypes from 'prop-types';

import DateTimeField from './DateTimeField';
import { getScheduleHint } from './contestFormUtils';

// Field name -> label, in display order.
export const SCHEDULE_FIELDS = {
  submissionStart: 'Submission Start',
  submissionEnd: 'Submission End',
  voteStart: 'Vote Start',
  voteEnd: 'Vote End',
};

/**
 * The timestamps of a contest's submission and voting windows: all four by default, or just
 * the given fields (Best of Year has no submission window).
 */
function ScheduleFields({
  errors, fields, onChange, values,
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
        gap: 2,
      }}
    >
      {fields.map((field) => (
        <DateTimeField
          key={field}
          label={SCHEDULE_FIELDS[field]}
          value={values[field]}
          onChange={(value) => onChange(field, value)}
          error={errors[field]}
          hint={getScheduleHint(field, values[field])}
        />
      ))}
    </Box>
  );
}

ScheduleFields.propTypes = {
  errors: PropTypes.objectOf(PropTypes.string).isRequired,
  fields: PropTypes.arrayOf(PropTypes.oneOf(Object.keys(SCHEDULE_FIELDS))),
  onChange: PropTypes.func.isRequired,
  values: PropTypes.objectOf(PropTypes.string).isRequired,
};

ScheduleFields.defaultProps = {
  fields: Object.keys(SCHEDULE_FIELDS),
};

export default ScheduleFields;
