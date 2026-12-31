import { useParams } from 'react-router-dom';
import Bill from '../components/Bill.jsx';
import ButtonLink from '../components/ButtonLink.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { Body } from './Band.jsx';
import OneThing from './OneThing.jsx';

export default function AdminBillPage() {
  const { orderNumber } = useParams();
  return (
    <>
      <PageMeta title={`Bill ${orderNumber}`} description="The bill of an order." />
      <h1 className="mx-auto max-w-[100rem] px-4 pt-8 text-4xl leading-none font-extrabold tracking-tight sm:px-6 print:hidden">Bill</h1>
      <OneThing path={`/api/admin/orders/${encodeURIComponent(orderNumber)}`} back={`/admin/orders/${orderNumber}`} backLabel="Back to the order">
        {({ order }) => <Body><Bill order={order}><ButtonLink to={`/admin/orders/${orderNumber}`} variant="outline">Back to the order</ButtonLink></Bill></Body>}
      </OneThing>
    </>
  );
}
