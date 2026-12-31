import Field from './Field.jsx';

const LINK = 'inline-flex min-h-11 cursor-pointer items-center py-1 font-display font-bold underline underline-offset-4 aria-disabled:cursor-default aria-disabled:no-underline';

/** The code from the text message, with a way to get another one. `code` comes from usePhoneCode. */
export default function PhoneCodeField({ code, intro, onAgain, ...field }) {
  return (
    <div>
      <p role="status" className="mb-5 rounded-3xl bg-turmeric-soft px-5 py-4 text-xl leading-snug font-semibold">{intro}</p>
      <Field label="Code from the message" hint="6 digits. It works for 10 minutes." inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={8} {...field} />
      <div className="mt-1 flex flex-wrap gap-x-6">
        <button type="button" aria-disabled={code.wait > 0} onClick={() => code.wait === 0 && onAgain()} className={LINK}>
          {code.wait > 0 ? `Send it again in ${code.wait} s` : 'Send it again'}
        </button>
        <button type="button" onClick={code.goBack} className={LINK}>Change the number</button>
      </div>
    </div>
  );
}
