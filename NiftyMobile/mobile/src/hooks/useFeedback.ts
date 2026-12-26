import { useCallback, useState } from 'react';
import { useScrollToTop } from '../components/AppShell';

/**
 * The result of the last action, shown at the top of the screen by ScreenFrame.
 * Errors scroll it into view, because the button that failed can be far below.
 */
export function useFeedback() {
  const scrollToTop = useScrollToTop();
  const [error, setErrorText] = useState('');
  const [notice, setNotice] = useState('');
  const setError = useCallback(
    (message: string) => {
      setErrorText(message);
      if (message) {
        scrollToTop();
      }
    },
    [scrollToTop],
  );
  return { error, notice, setError, setNotice, scrollToTop };
}
