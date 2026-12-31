import { amountOf, CODE_STATES, codeRules, codeState } from './offers.js';

/** A promo code as a coupon: what it takes off on the stub, the code and its rules on the rest. */
export default function PromoTicket({ promo }) {
  const { theme, label } = CODE_STATES[codeState(promo)];
  return (
    <div style={{ backgroundColor: theme.bg, color: theme.ink }} className="coupon grid min-w-0 grid-cols-[8rem_1fr] rounded-3xl [--tear:8rem] sm:grid-cols-[10rem_1fr] sm:[--tear:10rem]">
      <p className="grid content-center border-r-3 border-dashed border-current/50 px-2 text-center font-display leading-none font-extrabold">
        <span className="text-4xl tracking-tight break-words sm:text-5xl">{amountOf(promo)}</span> off
      </p>
      <div className="min-w-0 p-5">
        <h3 className="text-3xl leading-none font-extrabold break-all">{promo.code}</h3>
        <p className="mt-2 font-semibold">{label}</p>
        {codeRules(promo).map((rule) => <p key={rule}>{rule}</p>)}
      </div>
    </div>
  );
}
