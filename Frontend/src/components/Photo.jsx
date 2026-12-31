import { photoCopies } from '../lib/photoSizes.js';

/** A square photo. `sizes` says how wide it is shown, so that the browser picks the smallest file that is sharp. */
export default function Photo({ url, sizes, alt = '', ...props }) {
  const srcSet = photoCopies(url);
  // `srcSet` before `src`, or Safari downloads both
  return <img alt={alt} width="800" height="800" {...props} sizes={srcSet && sizes} srcSet={srcSet} src={url} />;
}
