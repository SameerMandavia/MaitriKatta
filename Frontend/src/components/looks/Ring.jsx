const AROUND = Array.from({ length: 24 }, (_, i) => i * 15);

/** A fine rangoli line around the large plate. */
export default function Ring({ colour, still }) {
  return (
    <svg aria-hidden="true" data-still={still || undefined} viewBox="-128 -128 256 256" fill="none" stroke={colour} className="ring-in pointer-events-none absolute -inset-[14%] size-[128%] max-w-none">
      <g className="ring-turn">
        <circle r="103.5" strokeWidth="1" />
        <circle r="110.5" strokeWidth="0.6" strokeOpacity="0.7" />
        {AROUND.map((angle) => (
          <g key={angle} transform={`rotate(${angle}) translate(0 -110.5)`}>
            <path d="M-4.2 0C-4.2 -5 -1 -6.5 0 -9C1 -6.5 4.2 -5 4.2 0" strokeWidth="0.8" />
            <circle cy="-3.5" r="0.9" fill={colour} stroke="none" />
          </g>
        ))}
        {AROUND.map((angle) => <circle key={angle} transform={`rotate(${angle + 7.5})`} cy="-110.5" r="0.9" fill={colour} stroke="none" />)}
      </g>
    </svg>
  );
}
