import { RotateCw } from 'lucide-react';
import { useEffect } from 'react';
import { useRouteError } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PlatePage from '../components/PlatePage.jsx';
import { reportProblem } from '../lib/problems.js';

const KEY = 'mk_reloaded_at';
const ONCE_IN_MS = 60_000;

/** After an update of the website, an open page asks for files that are gone. Each browser words that differently. */
const isOldVersion = (error) => /dynamically imported module|importing a module script|unable to preload/i.test(error?.message ?? '');

function reloadedJustNow() {
  try {
    const before = Number(sessionStorage.getItem(KEY));
    sessionStorage.setItem(KEY, String(Date.now()));
    return Date.now() - before < ONCE_IN_MS;
  } catch {
    return true; // without a memory it could go on forever
  }
}

/** Shown instead of a page that failed. The cart is stored in the browser, so nothing is lost. */
export default function CrashPage() {
  const error = useRouteError();
  useEffect(() => {
    reportProblem(error);
    if (isOldVersion(error) && navigator.onLine && !reloadedJustNow()) window.location.reload();
  }, [error]);
  return (
    <main>
      <PageMeta title="Something went wrong" description="This page did not load." hidden />
      <PlatePage className="min-h-dvh" title="Oops, we dropped a plate" text="This page did not load. Your cart is safe. Load the page again, and call us if it keeps happening.">
        <button type="button" onClick={() => window.location.reload()} className={`${buttonClass()} cursor-pointer`}><RotateCw aria-hidden="true" className="size-5 shrink-0" /> Load the page again</button>
        {/* A real page load, because the router may be what failed */}
        <a href="/" className={buttonClass('outline')}>Homepage</a>
      </PlatePage>
    </main>
  );
}
