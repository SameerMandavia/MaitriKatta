import { useId } from 'react';

export default function ConsentBox({ error, children, ...props }) {
  const id = useId();
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 leading-snug [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-4">
        <input
          type="checkbox"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? id : undefined}
          className="mt-0.5 shrink-0"
          {...props}
        />
        <span>{children}</span>
      </label>
      {error && <p id={id} className="mt-1 font-semibold text-chilli">{error}</p>}
    </div>
  );
}
