import Box from '@mui/material/Box';
import PropTypes from 'prop-types';
import LazyLoad from 'react-lazyload';

import types from '../common/types';

import Submission from './Submission';

const HEIGHT = 50;

/**
 * A small, lazy-loaded entry image for a table row. The table should sit in a scrolling
 * container, since the image loads as that container scrolls it into view.
 *
 * @param {Object} props
 * @param {string} [props.backgroundColor] - The entry's background color.
 * @param {string} props.imagePath - The URL path of the entry's image.
 * @param {string} [props.name] - The entry's name, used as the alt text.
 */
function EntryThumbnail({ backgroundColor, imagePath, name }) {
  return (
    <LazyLoad height={HEIGHT} offset={HEIGHT * 2} overflow resize scroll>
      <Box sx={{ height: HEIGHT }}>
        <Submission
          additionalStyles={{ maxHeight: '100%', maxWidth: '100%' }}
          backgroundColor={backgroundColor}
          imagePath={imagePath}
          name={name}
        />
      </Box>
    </LazyLoad>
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
