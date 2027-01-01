import { formatDistance, formatPaise } from '../lib/format.js';

const Row = ({ label, children }) => (
  <div className="flex justify-between gap-4">
    <dt>{label}</dt>
    <dd className="text-right font-semibold">{children}</dd>
  </div>
);

/** Prices of a quote or an order. `deliveryFeePaise` is null until the address has been checked. */
export default function Totals({ prices, totalLabel = 'Total' }) {
  const { subtotalPaise, discountPaise, promoCode, moneyOffPaise, moneyOffReason, distanceKm, deliveryFeePaise, gstPaise, gstRatePercent, totalPaise } = prices;
  return (
    <dl className="space-y-1.5">
      <Row label="Dishes">{formatPaise(subtotalPaise)}</Row>
      {discountPaise > 0 && <Row label={`Discount (${promoCode})`}>−{formatPaise(discountPaise)}</Row>}
      {gstPaise > 0 && <Row label={`GST (${Number(gstRatePercent)}%)`}>{formatPaise(gstPaise)}</Row>}
      <Row label={distanceKm == null ? 'Delivery' : `Delivery (${formatDistance(distanceKm)})`}>
        {deliveryFeePaise == null ? 'Depends on your address' : deliveryFeePaise === 0 ? 'Free' : formatPaise(deliveryFeePaise)}
      </Row>
      {moneyOffPaise > 0 && (
        <Row label={<>Money off{moneyOffReason && <span className="block text-base leading-snug wrap-anywhere">{moneyOffReason}</span>}</>}>−{formatPaise(moneyOffPaise)}</Row>
      )}
      <div className="flex items-end justify-between gap-4 pt-3 font-display font-extrabold">
        <dt className="text-xl">{deliveryFeePaise == null ? 'Total before delivery' : totalLabel}</dt>
        <dd className="text-4xl leading-none">{formatPaise(totalPaise)}</dd>
      </div>
    </dl>
  );
}
