import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';

/** The restaurant's name in Marathi, with the English name under it. */
export default function Logo({ className = '' }) {
  const name = useSite().settings?.restaurantName ?? 'Maitri Katta';
  return (
    <Link to="/" className={`inline-block font-display leading-none ${className}`}>
      <span lang="mr" className="font-katta block text-2xl leading-[1.15] font-extrabold sm:text-3xl sm:leading-[1.1]">
        मैत्री कट्टा
      </span>
      <span className="block text-sm font-semibold">{name}</span>
    </Link>
  );
}
