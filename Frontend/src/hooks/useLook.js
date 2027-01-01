import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { indiaDay } from '../lib/indiaDays.js';
import { LOOKS, lookOf, lookOn } from '../lib/looks.js';

const STORAGE_KEY = 'mk_looks';

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return []; // storage can be blocked by the browser
  }
}

/**
 * The festival look of this page today, or null. Only the homepage has one. Until the settings have loaded it follows
 * those of the last visit, so that the colours do not change before one's eyes. `/?look=holi` shows a look on any day.
 */
export function useLook() {
  const { settings } = useSite();
  const { pathname, search } = useLocation();
  const [last] = useState(read);
  useEffect(() => {
    if (!settings) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.festivalLooks ?? []));
    } catch {
      // The next visit starts without a look
    }
  }, [settings]);

  const list = settings ? (settings.festivalLooks ?? []) : last;
  const asked = new URLSearchParams(search).get('look');
  const look = pathname !== '/' ? null : asked && Object.hasOwn(LOOKS, asked) ? lookOf(list, asked) : lookOn(list, indiaDay());

  // Phones colour the bar of the browser like the top of the page
  const band = look?.band;
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!band || !meta) return undefined;
    const usual = meta.content;
    meta.content = band;
    return () => {
      meta.content = usual;
    };
  }, [band]);
  return look;
}
