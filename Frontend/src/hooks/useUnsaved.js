import { useCallback, useEffect, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import { ask } from '../lib/ask.js';

/**
 * Asks before leaving the page while `unsaved` is true. Use it once per page. Returns a function to call before the page
 * itself moves on, such as after saving.
 */
export function useUnsaved(unsaved) {
  const finished = useRef(false);
  const blocker = useBlocker(useCallback(() => unsaved && !finished.current, [unsaved]));
  useEffect(() => {
    if (blocker.state !== 'blocked') return undefined;
    let current = true;
    ask({ title: 'Leave without saving?', text: 'Your changes on this page will be lost.', yes: 'Leave without saving', no: 'Keep editing' }).then((leave) => {
      if (!current) return;
      if (leave) blocker.proceed();
      else blocker.reset();
    });
    return () => { current = false; };
  }, [blocker]);
  // Closing the tab: here the browser only allows its own question
  useEffect(() => {
    if (!unsaved) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);
  return () => { finished.current = true; };
}
