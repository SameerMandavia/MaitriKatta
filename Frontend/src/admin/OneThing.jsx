import { useEffect } from 'react';
import ErrorNotice from '../components/ErrorNotice.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { Body } from './Band.jsx';
import { BackLink, Loading } from './parts.jsx';

/** Loads what a form edits, then renders `children(data)`. With no `path` there is nothing to load: it is a new one. */
export default function OneThing({ path, back, backLabel, children }) {
  const { sessionEnded } = useAuth();
  const { data, error, retry } = useApi(path);
  useEffect(() => {
    if (error?.status === 401) sessionEnded();
  }, [error, sessionEnded]);
  if (data || !path) return children(data);
  return (
    <Body>
      {back && <BackLink to={back}>{backLabel}</BackLink>}
      {error ? <ErrorNotice message={error.message} onRetry={retry} /> : <Loading />}
    </Body>
  );
}
