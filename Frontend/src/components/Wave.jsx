/**
 * The soft edge of a coloured part of a page, in the text colour: `<Wave className="text-peach" />` goes below that part,
 * and with `top` above it. It stretches to the width of the page.
 */
export default function Wave({ top = false, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 100"
      preserveAspectRatio="none"
      fill="currentColor"
      // One pixel over the colour, or else some screens show a thin line in between
      className={`pointer-events-none block h-10 w-full sm:h-16 lg:h-22 ${top ? '-mb-px -scale-y-100' : '-mt-px'} ${className}`}
    >
      <path opacity="0.35" d="M0 0H1440V42C1330 22 1210 30 1070 62S800 104 640 76S300 24 170 52S50 82 0 78Z" />
      <path d="M0 0H1440V30C1340 52 1240 92 1090 84S850 22 690 20S430 70 290 76S90 60 0 34Z" />
    </svg>
  );
}
