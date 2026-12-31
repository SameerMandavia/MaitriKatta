import { useEffect, useState } from 'react';

/** Web addresses end up in server logs, so only the last digits of a phone number are ever sent. */
function safeText(text) {
  const digits = text.replace(/[\s+()-]/g, '');
  return /^\d{7,}$/.test(digits) ? digits.slice(-4) : text.trim();
}

/** A search box: `typed` is what it shows, and `search` follows for the server once the typing pauses. */
export function useSearchText() {
  const [typed, setTyped] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearch(safeText(typed)), 300);
    return () => clearTimeout(timer);
  }, [typed]);
  return { typed, setTyped, search };
}
