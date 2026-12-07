import Box from '@mui/material/Box';
import PropTypes from 'prop-types';

import types from '../common/types';

import Submission from './Submission';

/**
 * A small entry image for a table row, which the browser loads as it nears the viewport.
 *
 * @param {Object} props
 * @param {string} [props.backgroundColor] - The entry's background color.
 * @param {string} props.imagePath - The URL path of the entry's image.
 * @param {string} [props.name] - The entry's name, used as the alt text.
 */
function EntryThumbnail({ backgroundColor, imagePath, name }) {
  return (
    <Box sx={{ height: 50 }}>
      <Submission
        additionalStyles={{ maxHeight: '100%', maxWidth: '100%' }}
        backgroundColor={backgroundColor}
        imagePath={imagePath}
        lazy
        name={name}
      />
    </Box>
  );
}

EntryThumbnail.propTypes = {
  backgroundColor: types.backgroundColor,
  imagePath: PropTypes.string.isRequired,
  name: PropTypes.string,
};

EntryThumbnail.defaultProps = {
  backgroundColor: undefined,
  name: '',
};

export default EntryThumbnail;
