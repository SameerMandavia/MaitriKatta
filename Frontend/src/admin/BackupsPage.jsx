import { DatabaseBackup, TriangleAlert } from 'lucide-react';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useLive } from '../hooks/useLive.js';
import { formatDay, formatStamp } from '../lib/format.js';
import { CARD } from './buttons.js';
import { Loading } from './parts.jsx';
import { SettingsFrame } from './SettingsFrame.jsx';

const LATE_MS = 30 * 3_600_000; // the same as on the server
const size = (bytes) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

function headline(backups) {
  if (!backups) return 'Backups';
  if (backups.length === 0) return 'There is no backup yet';
  return Date.now() - new Date(backups[0].finishedAt) > LATE_MS ? 'The daily backup is missing' : 'Backups are up to date';
}

export default function BackupsPage() {
  const { data, error, loading, refresh } = useLive('/api/admin/backups');
  const title = headline(data);
  const fine = title === 'Backups are up to date';
  return (
    <>
      <PageMeta title="Backups" description="Copies of orders, customers, menu and settings." />
      <SettingsFrame title={title} text="Copies of everything: orders, customers, menu and settings.">
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={() => refresh()} /></div>}
        {loading && <Loading />}
        {data && !fine && (
          <p className="mb-5 flex items-start gap-3 rounded-3xl bg-amber px-5 py-4 leading-snug">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
            <span><strong>Ask your developer to check the backup service.</strong> The server makes a copy by itself every day, and it shows up here. If your hosting company makes the copies, check them there.</span>
          </p>
        )}
        {data?.length > 0 && (
          <section aria-labelledby="copies" className={`${CARD} mb-5 p-5 sm:p-6`}>
            <h2 id="copies" className="mb-2 text-2xl leading-tight font-extrabold">Last copies</h2>
            <ul className="divide-y divide-coal/12">
              {data.map(({ day, finishedAt, sizeBytes }) => (
                <li key={day} className="flex items-center gap-4 py-3">
                  <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-peach"><DatabaseBackup className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg leading-tight font-bold">{formatDay(day)}</p>
                    <p className="text-ink-soft">Made on {formatStamp(finishedAt)}</p>
                  </div>
                  <p className="font-semibold">{size(sizeBytes)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section aria-labelledby="bring-back" className={`${CARD} p-5 sm:p-6`}>
          <h2 id="bring-back" className="mb-1 text-2xl leading-tight font-extrabold">Bringing a copy back</h2>
          <p className="max-w-2xl">Your developer does this on the server, because everything after that copy is lost. The copies hold names, phone numbers and addresses, so they cannot be downloaded here.</p>
        </section>
      </SettingsFrame>
    </>
  );
}
