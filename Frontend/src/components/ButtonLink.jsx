import { Link } from 'react-router-dom';

const STYLES = {
  primary: 'bg-(--button) text-(--button-ink) hover:bg-(--button-hover)',
  light: 'bg-white text-orange hover:bg-cream',
  outline: 'border-2 border-current hover:bg-black/8',
};

export const buttonClass = (variant = 'primary') =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-1 font-display text-button font-bold transition-colors duration-200 ${STYLES[variant]}`;

export default function ButtonLink({ variant, className = '', ...props }) {
  return <Link className={`${buttonClass(variant)} ${className}`} {...props} />;
}
