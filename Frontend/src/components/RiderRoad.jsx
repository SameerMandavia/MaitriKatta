/** A rider between the restaurant and the door, while the order is on its way. It shows the step, not where the rider is. */
export default function RiderRoad() {
  return (
    <div aria-hidden="true" className="relative mb-6 h-32 overflow-hidden rounded-[2rem] bg-peach">
      <svg viewBox="0 0 90 80" className="absolute bottom-6 left-4 h-20 sm:left-8">
        <path d="M10 34h70v46H10z" fill="#fff" />
        <path d="M18 46h22v20H18z" className="fill-apricot" />
        <path d="M50 46h20v34H50z" className="fill-coal" />
        <path d="M12 12h66l10 20H2z" className="fill-orange" />
        <path d="M28 12h12l-2 20H22zM52 12h12l8 20H54z" fill="#fff" />
      </svg>
      <svg viewBox="0 0 90 80" className="absolute right-4 bottom-6 h-20 sm:right-8">
        <path d="M14 36h62v44H14z" fill="#fff" />
        <path d="M45 4l42 34H3z" className="fill-orange" />
        <path d="M37 50h17v30H37z" className="fill-coal" />
        <path d="M20 48h11v11H20zM60 48h11v11H60z" className="fill-amber" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-6 bg-coal">
        <div className="absolute inset-x-0 top-2.5 h-1 bg-[repeating-linear-gradient(90deg,#fff_0_1.25rem,transparent_1.25rem_2.5rem)] opacity-70" />
      </div>
      <div className="rider">
        <svg viewBox="0 0 110 90" className="h-22 w-auto overflow-visible">
          <g className="rider-body">
            <path d="M12 26h30v28H12z" className="fill-orange" />
            <path d="M20 40h14" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            <path d="M18 72c0-12 8-16 18-16h18l8 12h14L70 34h-8" fill="none" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" className="stroke-chilli" />
            <path d="M48 54l16 2 2 14" fill="none" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" className="stroke-coal" />
            <path d="M48 54l4-24" strokeWidth="14" strokeLinecap="round" className="stroke-leaf" />
            <path d="M53 32l14 6" strokeWidth="6" strokeLinecap="round" className="stroke-leaf" />
            <circle cx="56" cy="13" r="9" fill="#a9683f" />
            <path d="M46 13a10 10 0 0 1 20-2z" className="fill-amber" />
          </g>
          {[22, 80].map((x) => (
            <g key={x} className="rider-wheel">
              <circle cx={x} cy="76" r="10" fill="#fff" strokeWidth="5" className="stroke-coal" />
              <path d={`M${x - 8} 76h16M${x} 68v16`} strokeWidth="2" className="stroke-coal" />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
