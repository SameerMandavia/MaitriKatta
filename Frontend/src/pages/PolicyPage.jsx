import { useParams } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PolicyText from '../components/PolicyText.jsx';
import { useApi } from '../hooks/useApi.js';
import NotFoundPage from './NotFoundPage.jsx';

export default function PolicyPage() {
  const { slug } = useParams();
  const { data, error, loading, retry } = useApi(`/api/policies/${encodeURIComponent(slug)}`);
  if (error?.status === 404) return <NotFoundPage />;
  return (
    <article>
      <PageHeader title={data?.title ?? 'Policy'} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {loading && <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-[2rem] bg-turmeric-soft" />}
        {error && <ErrorNotice message={error.message} onRetry={retry} />}
        {data && (
          <div className="max-w-3xl">
            <PageMeta title={data.title} description={`${data.title} for orders placed on this website.`} />
            <PolicyText>{data.content}</PolicyText>
          </div>
        )}
      </div>
    </article>
  );
}
