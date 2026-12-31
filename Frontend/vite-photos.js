import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { PHOTO_WIDTHS } from './src/lib/photoSizes.js';

const NOT_COPIED = 'share.jpg'; // for link previews only

async function copyOf(file, width) {
  const { default: sharp } = await import('sharp');
  return sharp(await readFile(file)).resize({ width, withoutEnlargement: true }).webp({ quality: 58, effort: 6 }).toBuffer();
}

/** Makes small WebP copies of the photos in `public/images`, so that a photo is replaced by replacing one file. */
export function photoCopiesPlugin() {
  let folder;
  let mode;
  return {
    name: 'photo-copies',
    configResolved(config) {
      folder = config.publicDir;
      mode = config.mode;
    },
    configureServer(server) {
      const made = new Map();
      server.middlewares.use(async (request, response, next) => {
        const [, name, width] = decodeURIComponent(request.url.split('?')[0]).match(/^\/(images\/[\w/-]+)-(\d+)\.webp$/) ?? [];
        if (!PHOTO_WIDTHS.includes(Number(width))) return next();
        try {
          if (!made.has(request.url)) made.set(request.url, await copyOf(path.join(folder, `${name}.jpg`), Number(width)));
          response.setHeader('Content-Type', 'image/webp');
          return response.end(made.get(request.url));
        } catch {
          return next();
        }
      });
      server.watcher.on('change', () => made.clear());
    },
    async generateBundle() {
      if (mode === 'test') return;
      const files = (await readdir(path.join(folder, 'images'), { recursive: true })).filter((file) => file.endsWith('.jpg') && file !== NOT_COPIED);
      await Promise.all(files.flatMap((file) => PHOTO_WIDTHS.map(async (width) => {
        const fileName = `images/${file.replaceAll('\\', '/').replace(/\.jpg$/, '')}-${width}.webp`;
        this.emitFile({ type: 'asset', fileName, source: await copyOf(path.join(folder, 'images', file), width) });
      })));
    },
  };
}
