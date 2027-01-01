import { MapPin, Phone } from 'lucide-react';
import { formatPhone } from '../lib/format.js';
import { OUTLINE } from './buttons.js';

/** Where an order goes, with the way there and the customer one tap away. */
export default function DeliverTo({ order }) {
  return (
    <>
      <p className="text-xl font-semibold break-words">{order.customerName}</p>
      <p className="break-words">{order.deliveryAddress}</p>
      {/* Deleted accounts leave no phone number and no address */}
      <div className="mt-4 flex flex-wrap gap-2 empty:hidden">
        {order.customerPhone && <a href={`tel:${order.customerPhone}`} className={`${OUTLINE} px-4! whitespace-nowrap`}><Phone aria-hidden="true" className="size-5 shrink-0" /> {formatPhone(order.customerPhone)}</a>}
        {order.deliveryAddress && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.deliveryAddress)}`} target="_blank" rel="noreferrer" className={`${OUTLINE} px-4!`}><MapPin aria-hidden="true" className="size-5 shrink-0" /> Map</a>}
      </div>
    </>
  );
}
