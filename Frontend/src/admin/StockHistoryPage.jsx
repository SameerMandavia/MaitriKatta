import { useState } from 'react';
import PageMeta from '../components/PageMeta.jsx';
import { CARD } from './buttons.js';
import { MenuTabs } from './Tabs.jsx';
import Pills from './Pills.jsx';
import { REASONS } from './stock.js';
import StockHistory from './StockHistory.jsx';
import Top from './Top.jsx';

export default function StockHistoryPage() {
  const [reason, setReason] = useState('');
  return (
    <>
      <PageMeta title="Stock history" description="Every change of stock." />
      <Top title="Stock history">
        <MenuTabs />
        <div className={`${CARD} p-4 sm:p-5`}>
          <Pills label="Reason" value={reason} onChange={setReason} options={[['', 'All'], ...Object.entries(REASONS)]} />
          <div className="mt-3"><StockHistory key={reason} reason={reason} /></div>
        </div>
      </Top>
    </>
  );
}
