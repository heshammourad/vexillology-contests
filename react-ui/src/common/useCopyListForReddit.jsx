/**
 * Copies a labeled list to the clipboard as Markdown, for pasting into a Reddit post, and
 * reports the result in the snackbar.
 */

import useSnackbarState from './useSnackbarState';

const useCopyListForReddit = () => {
  const updateSnackbarState = useSnackbarState();

  /**
   * @param {{ label: string, text: (string|number) }[]} items
   * @param {Object} types - The snackbarTypes to show on success and on error.
   */
  const copyListForReddit = async (items, { success, error }) => {
    const markdown = items
      .map(({ label, text }) => `- **${label}**: ${text}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(markdown);
      updateSnackbarState(success);
    } catch {
      updateSnackbarState(error);
    }
  };

  return copyListForReddit;
};

export default useCopyListForReddit;
