import { NavLink } from 'react-router-dom';

const FRAME = 'mb-6 grid grid-cols-2 gap-1 rounded-full bg-peach p-1 font-display text-lg font-bold';
const TAB = 'grid min-h-11 cursor-pointer place-items-center rounded-full text-ink-soft transition-colors duration-200 hover:text-coal';

/** Log in or sign up, as two pages. `state` is handed on, because it holds where the customer wanted to go. */
export function AuthLinks({ state }) {
  return (
    <nav aria-label="Log in or sign up" className={FRAME}>
      {[['/login', 'Log in'], ['/signup', 'Sign up']].map(([to, label]) => (
        <NavLink key={to} to={to} state={state} replace preventScrollReset className={`${TAB} aria-[current=page]:bg-white aria-[current=page]:text-coal aria-[current=page]:shadow-sm`}>{label}</NavLink>
      ))}
    </nav>
  );
}

/** The same choice where the customer stays on the page. */
export function AuthChoice({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Log in or sign up" className={FRAME}>
      {[['login', 'Log in'], ['signup', 'Sign up']].map(([key, label]) => (
        <label key={key} className={`${TAB} relative has-checked:bg-white has-checked:text-coal has-checked:shadow-sm has-focus-visible:outline-3 has-focus-visible:outline-offset-2`}>
          <input type="radio" name="auth" checked={value === key} onChange={() => onChange(key)} className="sr-only" />
          {label}
        </label>
      ))}
    </div>
  );
}
