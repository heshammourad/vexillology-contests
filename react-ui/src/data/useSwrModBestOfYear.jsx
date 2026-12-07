/**
 * Get this year's Best of Year candidates, defaults, and contest if it's been started
 */

import useSwrAuth from './useSwrAuth';

const useSwrModBestOfYear = () => useSwrAuth('/mod/bestOfYear');

export default useSwrModBestOfYear;
