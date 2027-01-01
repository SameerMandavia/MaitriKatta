import { useAuth } from '../context/AuthContext.jsx';
import { isOffice } from '../lib/roles.js';
import { Body } from './Band.jsx';
import OrderingSwitch from './OrderingSwitch.jsx';

/** The top of a dashboard page: what it is, the switch for new orders, and the buttons in `actions`. */
export default function Top({ back, title, text, actions, children }) {
  const { user } = useAuth();
  return (
    <Body>
      {back}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-4xl leading-none font-extrabold tracking-tight break-words">{title}</h1>
          {text && <div className="mt-1.5 text-ink-soft">{text}</div>}
        </div>
        <div className="flex flex-wrap gap-3">{actions}{isOffice(user) && <OrderingSwitch />}</div>
      </header>
      {children}
    </Body>
  );
}
