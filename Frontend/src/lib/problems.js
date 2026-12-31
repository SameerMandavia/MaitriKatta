import { BASE_URL } from './api.js';

const MOST = 5; // per visit: one mistake can fail over and over
const told = new Set();
/** Not our mistakes: lost connections, files of an older version, and noise from browsers and their extensions. */
const IGNORED = /ResizeObserver|dynamically imported module|importing a module script|unable to preload|Failed to fetch|Load failed|NetworkError|^Script error/i;

/** Tells the server about an error in this browser, for the list of problems in the dashboard. */
export function reportProblem(error) {
  const message = error?.message ? `${error.name}: ${error.message}` : String(error);
  // An ApiError is an answer that the page deals with
  if (error?.name === 'AbortError' || error?.status !== undefined || IGNORED.test(message) || told.size >= MOST || told.has(message)) return;
  told.add(message);
  const body = JSON.stringify({
    message: message.slice(0, 300),
    path: window.location.pathname.slice(0, 300),
    stack: (error?.stack ?? '').slice(0, 1500),
    browser: navigator.userAgent.slice(0, 300),
  });
  // `keepalive`, as the page may be about to close. When this fails too, there is nobody left to tell
  fetch(`${BASE_URL}/api/problems`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
}

/** For errors that nothing else catches. */
export function watchForProblems() {
  window.addEventListener('error', ({ error, message }) => reportProblem(error ?? message));
  window.addEventListener('unhandledrejection', ({ reason }) => reportProblem(reason));
}
