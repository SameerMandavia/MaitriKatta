import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { photoCopiesPlugin } from './vite-photos.js';

const PUBLIC_PAGES = ['/', '/menu', '/policies/terms', '/policies/privacy', '/policies/cancellation-refund'];
const PRIVATE_PAGES = ['/admin', '/cart', '/checkout', '/orders', '/profile'];

/** Adds what needs the full address of the website: the picture of link previews, sitemap.xml and robots.txt. */
function seoFiles(siteUrl) {
  const tag = (attrs) => ({ tag: 'meta', attrs: { 'data-default': true, ...attrs }, injectTo: 'head' });
  return {
    name: 'seo-files',
    transformIndexHtml: () =>
      siteUrl
        ? [
            tag({ property: 'og:url', content: `${siteUrl}/` }),
            tag({ property: 'og:image', content: `${siteUrl}/images/share.jpg` }),
            tag({ property: 'og:image:width', content: '1200' }),
            tag({ property: 'og:image:height', content: '630' }),
            tag({ name: 'twitter:card', content: 'summary_large_image' }),
          ]
        : [],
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

/** Opens the connection to the API while the scripts are still loading. */
const preconnect = (apiUrl) => ({
  name: 'preconnect',
  transformIndexHtml: () => (apiUrl ? [{ tag: 'link', attrs: { rel: 'preconnect', href: new URL(apiUrl).origin, crossorigin: 'use-credentials' }, injectTo: 'head' }] : []),
});

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    photoCopiesPlugin(),
    preconnect(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL),
    seoFiles((loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL ?? '').replace(/\/+$/, '')),
  ],
  // The backend only accepts its configured origin, so do not drift to another port
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
  },
}));
