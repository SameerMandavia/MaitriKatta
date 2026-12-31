import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta.jsx';
import { Body } from './Band.jsx';
import OneThing from './OneThing.jsx';
import { SettingsBand } from './SettingsFrame.jsx';

const GREEN = { bg: '#0f6b4f', ink: '#fff3d6' };
const YELLOW = { bg: '#f7b51d', ink: '#48111b' };

function Policies({ policies }) {
  const waiting = policies.filter((policy) => policy.needsReview).length;
  return (
    <>
      <SettingsBand title="Policy pages" theme={waiting ? YELLOW : GREEN}>
        <p className="mt-3 text-xl">{waiting ? `${waiting} of ${policies.length} still ${waiting === 1 ? 'needs' : 'need'} checking before you open for real.` : 'Every page has been checked.'}</p>
      </SettingsBand>
      <Body>
        <ul className="grid gap-4 md:grid-cols-2">
          {policies.map(({ slug, title, needsReview }) => (
            <li key={slug} style={needsReview ? { backgroundColor: YELLOW.bg, color: YELLOW.ink } : { backgroundColor: GREEN.bg, color: GREEN.ink }} className="rounded-[2rem] p-6">
              <h2 className="text-3xl leading-none font-extrabold"><Link to={`/admin/settings/policies/${slug}`} className="underline underline-offset-4">{title}</Link></h2>
              <p className="mt-2">{needsReview ? 'Needs checking' : 'Checked'}</p>
            </li>
          ))}
        </ul>
      </Body>
    </>
  );
}

export default function PoliciesPage() {
  return (
    <>
      <PageMeta title="Policy pages" description="Terms, privacy and refunds." />
      <OneThing path="/api/policies">{(policies) => <Policies policies={policies} />}</OneThing>
    </>
  );
}
