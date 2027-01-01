import { Printer, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { isOffice } from '../lib/roles.js';
import RowMenu, { ITEM } from '../components/RowMenu.jsx';

/** What is needed less often for an order. */
export default function OrderMenu({ order }) {
  const { user } = useAuth();
  const to = `/admin/orders/${order.orderNumber}`;
  return (
    <RowMenu name={order.orderNumber} id={`more-${order.orderNumber}`}>
      {() => (
        <>
          <Link to={`${to}/ticket`} className={ITEM}><Printer aria-hidden="true" className="size-5 shrink-0" /> Print ticket</Link>
          {isOffice(user) && <Link to={to} state={{ cancel: true }} className={`${ITEM} text-chilli`}><X aria-hidden="true" className="size-5 shrink-0" /> Cancel order</Link>}
        </>
      )}
    </RowMenu>
  );
}
