import { Check, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta.jsx';
import { CARD } from './buttons.js';
import OneThing from './OneThing.jsx';
import { SettingsFrame } from './SettingsFrame.jsx';

function Policies({ policies }) {
  const waiting = policies.filter((policy) => policy.needsReview).length;
  return (
    <>
      <p className="mb-4">{waiting ? `${waiting} of ${policies.length} still ${waiting === 1 ? 'needs' : 'need'} checking before you open for real.` : 'Every page has been checked.'}</p>
      <ul className={`${CARD} divide-y divide-maroon-deep/12 px-5 sm:px-6`}>
        {policies.map(({ slug, title, needsReview }) => (
          <li key={slug} className="flex flex-wrap items-center justify-between gap-x-4 py-3">
            <h2 className="text-xl leading-tight font-bold"><Link to={`/admin/settings/policies/${slug}`} className="inline-block py-2 underline underline-offset-4">{title}</Link></h2>
            <p className={`flex items-center gap-2 rounded-full px-3 py-0.5 font-semibold ${needsReview ? 'bg-turmeric' : 'text-leaf'}`}>{needsReview ? <TriangleAlert aria-hidden="true" className="size-5 shrink-0" /> : <Check aria-hidden="true" className="size-5 shrink-0" />} {needsReview ? 'Needs checking' : 'Checked'}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function PoliciesPage() {
  return (
    <>
      <PageMeta title="Policy pages" description="Terms, privacy and refunds." />
      <SettingsFrame title="Policy pages">
        <OneThing inside path="/api/policies">{(policies) => <Policies policies={policies} />}</OneThing>
      </SettingsFrame>
    </>
  );
}
