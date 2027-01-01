import { useState } from 'react';
import { FIELD } from './fieldStyle.js';

/** A password that can be shown, to check it for typing mistakes. */
export default function PasswordInput(props) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={shown ? 'text' : 'password'} autoCapitalize="none" spellCheck={false} className={`${FIELD} pr-20`} />
      <button
        type="button"
        aria-label={shown ? 'Hide password' : 'Show password'}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0.5 right-1 min-w-11 cursor-pointer rounded-xl px-3 font-display font-bold underline underline-offset-4"
      >
        {shown ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}
