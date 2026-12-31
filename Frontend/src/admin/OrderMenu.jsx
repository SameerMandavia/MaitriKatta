import { Phone, Printer, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import RowMenu, { ITEM } from './RowMenu.jsx';

/** What is needed less often for an order. */
export default function OrderMenu({ order }) {
  const to = `/admin/orders/${order.orderNumber}`;
  return (
    <RowMenu name={order.orderNumber} id={`more-${order.orderNumber}`}>
      {() => (
        <>
          <Link to={`${to}/ticket`} className={ITEM}><Printer aria-hidden="true" className="size-5 shrink-0" /> Print ticket</Link>
          {order.customerPhone && <a href={`tel:${order.customerPhone}`} className={ITEM}><Phone aria-hidden="true" className="size-5 shrink-0" /> Call customer</a>}
          <Link to={to} state={{ cancel: true }} className={`${ITEM} text-chilli`}><X aria-hidden="true" className="size-5 shrink-0" /> Cancel order</Link>
        </>
      )}
    </RowMenu>
  );
}
