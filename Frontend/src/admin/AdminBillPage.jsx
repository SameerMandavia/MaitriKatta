import { useParams } from 'react-router-dom';
import Bill from '../components/Bill.jsx';
import ButtonLink from '../components/ButtonLink.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { STATUS_THEMES } from '../components/orderStatus.jsx';
import { Band, Body } from './Band.jsx';
import OneThing from './OneThing.jsx';

export default function AdminBillPage() {
  const { orderNumber } = useParams();
  return (
    <>
      <PageMeta title={`Bill ${orderNumber}`} description="The bill of an order." />
      <div className="print:hidden"><Band theme={STATUS_THEMES.DELIVERED}><h1 className="text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">Bill</h1></Band></div>
      <OneThing path={`/api/admin/orders/${encodeURIComponent(orderNumber)}`} back={`/admin/orders/${orderNumber}`} backLabel="Back to the order">
        {({ order }) => <Body><Bill order={order}><ButtonLink to={`/admin/orders/${orderNumber}`} variant="outline">Back to the order</ButtonLink></Bill></Body>}
      </OneThing>
    </>
  );
}
