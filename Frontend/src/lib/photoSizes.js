/** The widths, in pixels, in which the build makes a WebP copy of every photo in `public/images`. */
export const PHOTO_WIDTHS = [240, 480, 640, 800];
const OWN_PHOTO = /^(\/images\/.+)\.jpg$/;

/** The copies of one of the site's own photos, or undefined for anything else, such as an uploaded photo. */
export function photoCopies(url) {
  const name = url?.match(OWN_PHOTO)?.[1];
  return name && PHOTO_WIDTHS.map((width) => `${name}-${width}.webp ${width}w`).join(', ');
}
