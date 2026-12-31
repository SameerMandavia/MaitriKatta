import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Bill from '../components/Bill.jsx';
import ButtonLink from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import NotFoundPage from './NotFoundPage.jsx';

export default function BillPage() {
  const { orderNumber } = useParams();
  const { sessionEnded } = useAuth();
  const { data: order, error, loading, retry } = useApi(`/api/orders/${encodeURIComponent(orderNumber)}`);
  useEffect(() => {
    if (error?.status === 401) sessionEnded();
  }, [error, sessionEnded]);
  if (error?.status === 404) return <NotFoundPage />;
  return (
    <>
      <PageMeta title={`Bill ${orderNumber}`} description="The bill of an order." hidden />
      <div className="print:hidden"><PageHeader title="Your bill" /></div>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 print:p-0">
        {loading && <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-[2rem] bg-turmeric-soft" />}
        {error && <ErrorNotice message={error.message} onRetry={retry} />}
        {order && <Bill order={order}><ButtonLink to={`/orders/${orderNumber}`} variant="outline">Back to the order</ButtonLink></Bill>}
      </div>
    </>
  );
}
