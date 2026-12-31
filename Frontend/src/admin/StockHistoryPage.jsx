import { useState } from 'react';
import PageMeta from '../components/PageMeta.jsx';
import { Band, Body } from './Band.jsx';
import { BackLink } from './parts.jsx';
import Pills from './Pills.jsx';
import { REASONS, STOCK_STATES } from './stock.js';
import StockHistory from './StockHistory.jsx';

export default function StockHistoryPage() {
  const [reason, setReason] = useState('');
  return (
    <>
      <PageMeta title="Stock history" description="Every change of stock." />
      <Band theme={STOCK_STATES.LOW.theme}>
        <BackLink to="/admin/menu">Back to the menu</BackLink>
        <h1 className="mb-6 text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">Stock history</h1>
        <Pills label="Reason" value={reason} onChange={setReason} options={[['', 'All'], ...Object.entries(REASONS)]} />
      </Band>
      <Body>
        <StockHistory key={reason} reason={reason} />
      </Body>
    </>
  );
}
