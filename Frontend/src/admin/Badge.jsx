/** Where something stands, in the colours of that state. A `quiet` one is only green words, so that the others stand out. */
export default function Badge({ theme, quiet = false, className = '', children }) {
  if (quiet) return <span className={`font-semibold text-leaf ${className}`}>{children}</span>;
  return <span style={{ backgroundColor: theme.bg, color: theme.ink }} className={`inline-block w-fit rounded-full px-3 py-0.5 font-display text-base leading-snug font-bold whitespace-nowrap ${className}`}>{children}</span>;
}
