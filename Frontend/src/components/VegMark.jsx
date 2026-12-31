/** The square mark used on Indian food packaging: a green dot for veg, a brown triangle for non-veg. */
export default function VegMark({ veg, className = '' }) {
  return (
    <svg viewBox="0 0 20 20" role="img" aria-label={veg ? 'Veg' : 'Non-veg'} className={`size-5 shrink-0 ${className}`}>
      <rect x="1" y="1" width="18" height="18" rx="2" fill="#fff" stroke={veg ? '#1F7A3D' : '#8B3A1C'} strokeWidth="2" />
      {veg ? <circle cx="10" cy="10" r="4.5" fill="#1F7A3D" /> : <path d="M10 5l5 9H5z" fill="#8B3A1C" />}
    </svg>
  );
}
