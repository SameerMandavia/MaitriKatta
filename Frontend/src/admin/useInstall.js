import { useEffect, useState } from 'react';
import { BASE_URL } from '../lib/api.js';

const SCOPE = '/admin';

/**
 * Makes the dashboard an app for the home screen. Returns a function that offers to install it, or null when the
 * browser has nothing to offer: it is installed already, or it is an iPhone, where people use the Share menu.
 */
export function useInstall() {
  const [offer, setOffer] = useState(null);
  useEffect(() => {
    // Only in the finished website: while developing, stored files would hide changes
    if (import.meta.env.PROD) navigator.serviceWorker?.register(`/admin-sw.js?api=${encodeURIComponent(BASE_URL)}`, { scope: SCOPE }).catch(() => {});
    const keep = (event) => {
      event.preventDefault(); // the button in the navigation offers it instead of the browser
      setOffer(event);
    };
    const done = () => setOffer(null);
    window.addEventListener('beforeinstallprompt', keep);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('beforeinstallprompt', keep);
      window.removeEventListener('appinstalled', done);
    };
  }, []);
  return (
    offer &&
    (async () => {
      await offer.prompt();
      setOffer(null); // an offer works once
    })
  );
}
