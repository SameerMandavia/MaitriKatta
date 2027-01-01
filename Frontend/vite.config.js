import { createHash } from 'node:crypto';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { earlyScript } from './src/lib/early.js';
import { photoCopiesPlugin } from './vite-photos.js';

const PUBLIC_PAGES = ['/', '/menu', '/policies/terms', '/policies/privacy', '/policies/cancellation-refund'];
const PRIVATE_PAGES = ['/admin', '/cart', '/checkout', '/orders', '/profile'];

const SETTINGS_WAIT_MS = 5000;

/** Puts the words that staff chose for shared links into the page, as they are when the website is built. */
async function withShareWords(html, apiUrl) {
  const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  const { restaurantName, shareTitle, shareText } = await fetch(`${apiUrl}/api/settings`, { signal: AbortSignal.timeout(SETTINGS_WAIT_MS) }).then((response) => response.json());
  if (!restaurantName || !shareTitle || !shareText) throw new Error('The API has no words for shared links');
  const title = escape(`${restaurantName} | ${shareTitle}`);
  return html
    .replace(/(<title data-default>)[^<]*/, (_, tag) => tag + title)
    .replace(/(property="og:title" content=")[^"]*/, (_, tag) => tag + title)
    .replace(/((?:name="description"|property="og:description") content=")[^"]*/g, (_, tag) => tag + escape(shareText));
}

/** Adds what needs the full address of the website: the words and picture of link previews, sitemap.xml and robots.txt. */
function seoFiles(siteUrl, apiUrl) {
  const tag = (attrs) => ({ tag: 'meta', attrs: { 'data-default': true, ...attrs }, injectTo: 'head' });
  return {
    name: 'seo-files',
    async transformIndexHtml(html) {
      if (!siteUrl) return [];
      const words = await withShareWords(html, apiUrl).catch((error) => {
        console.warn(`Shared links keep the standard words, as the settings could not be read: ${error.message}`);
        return html;
      });
      return {
        html: words,
        tags: [
          tag({ property: 'og:url', content: `${siteUrl}/` }),
          tag({ property: 'og:image', content: `${apiUrl}/api/restaurant/share-picture` }),
          tag({ property: 'og:image:width', content: '1200' }),
          tag({ property: 'og:image:height', content: '630' }),
          tag({ name: 'twitter:card', content: 'summary_large_image' }),
        ],
      };
    },
    generateBundle() {
      const robots = ['User-agent: *', ...PRIVATE_PAGES.map((path) => `Disallow: ${path}`)];
      if (siteUrl) {
        robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`);
        const urls = PUBLIC_PAGES.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`).join('\n');
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        });
      } else {
        this.warn('VITE_SITE_URL is not set, so there is no sitemap and links have no preview picture.');
      }
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `${robots.join('\n')}\n` });
    },
  };
}

/**
 * Asks the API for the first dishes while the scripts are still loading, and tells the browser what this page may load
 * and run, so that text which slips through somewhere can never become a script. The build only: while developing, Vite
 * needs scripts of its own.
 */
function firstLines(apiUrl) {
  const api = apiUrl ? new URL(apiUrl).origin : '';
  const early = earlyScript(apiUrl);
  const policy = [
    "default-src 'none'",
    // Turnstile, which keeps robots from asking for text messages
    'frame-src https://challenges.cloudflare.com',
    `script-src 'self' https://challenges.cloudflare.com 'sha256-${createHash('sha256').update(early).digest('base64')}'`,
    "style-src 'self'",
    "font-src 'self' data:",
    `img-src 'self' data: blob: ${api}`,
    `connect-src 'self' ${api}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
  ].map((line) => line.trim()).join('; ');
  return {
    name: 'first-lines',
    apply: 'build',
    transformIndexHtml: (html) => html.replace(/<meta charset[^>]*>/, (charset) => `${charset}
    <meta http-equiv="Content-Security-Policy" content="${policy}" />
    <script>${early}</script>`),
  };
}

export default defineConfig(({ mode }) => {
  const { VITE_API_URL: apiUrl = 'http://localhost:8080', VITE_SITE_URL: siteUrl = '' } = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [
      react(),
      tailwindcss(),
      photoCopiesPlugin(),
      firstLines(apiUrl),
      seoFiles(siteUrl.replace(/\/+$/, ''), apiUrl),
    ],
    // The backend only accepts its configured origin, so do not drift to another port
    server: { port: 5173, strictPort: true },
    // Lets a reported problem be traced to the line it came from. Browsers fetch these only for their developer tools.
    build: { sourcemap: true },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.js',
      testTimeout: 20_000,
    },
  };
});
