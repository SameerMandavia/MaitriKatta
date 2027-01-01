// Lucide has no pictures of brands, so these are drawn here in its style
const Brand = ({ className = 'size-5', children }) => <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${className} shrink-0`}>{children}</svg>;

export const Instagram = (props) => <Brand {...props}><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></Brand>;
export const Facebook = (props) => <Brand {...props}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></Brand>;
export const WhatsApp = (props) => <Brand {...props}><path d="M3 21l1.7-5A9 9 0 1 1 8 19.3z" /><path d="M8.7 8.2c-.7 3.7 3.4 7.7 7 7.1.9-.2 1.2-1.5.9-1.9l-2-1-1.1 1c-1.3-.5-2.3-1.5-2.8-2.8l1-1.1-1-2c-.5-.3-1.8-.1-2 .7z" /></Brand>;
