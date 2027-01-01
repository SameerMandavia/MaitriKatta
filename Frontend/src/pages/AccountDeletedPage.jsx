import { House } from 'lucide-react';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AccountDeletedPage() {
  const { sessionEnded } = useAuth();
  const deleted = useLocation().state?.deleted;
  useEffect(() => {
    if (deleted) sessionEnded();
  }, [deleted, sessionEnded]);
  return (
    <>
      <PageMeta title="Account deleted" description="Your account has been deleted." hidden />
      <PageHeader title="Your account is deleted">
        <p className="mt-4 mb-6 max-w-2xl text-xl font-bold">Your personal details are gone from our records. You are welcome back any time.</p>
        <ButtonLink to="/"><House aria-hidden="true" className="size-5 shrink-0" /> Go to the homepage</ButtonLink>
      </PageHeader>
    </>
  );
}
