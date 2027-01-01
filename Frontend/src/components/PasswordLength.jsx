import { Circle, CircleCheck } from 'lucide-react';

/** The one rule for a new password, ticked off while typing. */
export default function PasswordLength({ password, least = 8 }) {
  const enough = password.length >= least;
  const Icon = enough ? CircleCheck : Circle;
  return (
    <span className={`flex items-center gap-1.5 ${enough ? 'font-semibold text-leaf' : ''}`}>
      <Icon aria-hidden="true" className="size-5 shrink-0" /> {least} characters or more
    </span>
  );
}
