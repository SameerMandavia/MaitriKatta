import { useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { SITE_URL } from '../lib/siteUrl.js';
import { wordsOf } from '../lib/website.js';

/** React moves these tags into <head>. Without a title it is the homepage. `hidden` keeps a page out of search engines. */
export default function PageMeta({ title, description, hidden = false }) {
  const { pathname } = useLocation();
  const { settings } = useSite();
  const name = wordsOf(settings, 'restaurantName');
  const fullTitle = title ? `${title} | ${name}` : `${name} | ${wordsOf(settings, 'shareTitle')}`;
  // Without filters, so that every version of the menu counts as one page
  const url = SITE_URL && !hidden ? SITE_URL + pathname : null;
  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {hidden && <meta name="robots" content="noindex" />}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={name} />
      {url && <link rel="canonical" href={url} />}
      {url && <meta property="og:url" content={url} />}
      {url && <meta property="og:image" content={settings?.shareImageUrl ?? `${SITE_URL}/images/share.jpg`} />}
      {url && <meta name="twitter:card" content="summary_large_image" />}
    </>
  );
}
