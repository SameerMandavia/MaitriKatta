import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { wordsOf } from '../lib/website.js';

/** A plate with a leaf on it in a rounded square, as in `favicon.svg`. What is behind it shows through the plate. */
function Mark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className="size-10 shrink-0 sm:size-12">
      <path fill="currentColor" fillRule="evenodd" d="M18 0H46A18 18 0 0 1 64 18V46A18 18 0 0 1 46 64H18A18 18 0 0 1 0 46V18A18 18 0 0 1 18 0ZM32 9a23 23 0 1 0 0 46a23 23 0 1 0 0-46Z" />
      <circle cx="32" cy="32" r="17.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path fill="currentColor" d="M23 37c0-9 7-15 18-15 0 11-7 17-18 15z" />
    </svg>
  );
}

/** The plate or the restaurant's own picture, its name in Marathi, and the English name under it. In one colour: white on orange, or orange on a light background. */
export default function Logo({ className = '' }) {
  const { settings } = useSite();
  const name = wordsOf(settings, 'restaurantName');
  const marathi = wordsOf(settings, 'marathiName');
  return (
    <Link to="/" data-logo className={`inline-flex items-center gap-2 font-display leading-none sm:gap-2.5 ${className}`}>
      {settings?.logoImageUrl ? <img src={settings.logoImageUrl} alt="" width="48" height="48" className="size-10 shrink-0 rounded-xl bg-white object-cover sm:size-12" /> : <Mark />}
      <span>
        {marathi && (
          <span lang="mr" className="font-katta block text-2xl leading-[1.15] font-extrabold whitespace-nowrap sm:text-3xl sm:leading-[1.1]">
            {marathi}
          </span>
        )}
        <span className={`block font-bold ${marathi ? 'text-sm' : 'text-xl'}`}>{name}</span>
      </span>
    </Link>
  );
}
