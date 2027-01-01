import { Link } from 'react-router-dom';

/** The next step on phones and tablets, in reach just above the `TabBar`. Its place is announced when the words change. */
export default function BottomLink({ show, to, icon: Icon, label, shine = false, onClick, children }) {
  return (
    <div role="status" className="pointer-events-none sticky bottom-(--tabs) z-30 mx-auto max-w-xl px-3 pb-3 lg:hidden">
      {show && (
        <Link
          to={to}
          onClick={onClick}
          className="toast-in pointer-events-auto flex min-h-14 items-center gap-3 rounded-full glass border border-white/80 py-1 pr-1.5 pl-5 font-display text-button leading-tight font-bold text-coal shadow-soft"
        >
          <Icon aria-hidden="true" className="size-5 shrink-0" />
          <span className="flex-1">{children}</span>{' '}
          <span className={`rounded-full bg-orange px-5 py-2 leading-tight text-white ${shine ? 'shine' : ''}`}>{label}</span>
        </Link>
      )}
    </div>
  );
}
