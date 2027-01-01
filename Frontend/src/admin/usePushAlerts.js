import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

/** The public key as the bytes that browsers want. */
const bytes = (key) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (letter) => letter.charCodeAt(0));

const save = ({ endpoint }) => api.post('/api/admin/push', { endpoint });

/** Ends the alerts on this device. The server notices by itself at the next order. */
export async function stopAlerts() {
  const registration = await navigator.serviceWorker?.getRegistration('/admin');
  const subscription = await registration?.pushManager?.getSubscription();
  await subscription?.unsubscribe();
}

/**
 * Alerts about orders while the dashboard is closed. `available` is false until it is known that the server sends them
 * and this browser can show them. While developing there is no service worker, and so there are no alerts.
 */
export function usePushAlerts(wanted = true) {
  const [setup, setSetup] = useState(null);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);

  useEffect(() => {
    if (!wanted || !navigator.serviceWorker || !('PushManager' in window)) return undefined;
    let current = true;
    const find = async () => {
      const { publicKey } = await api.get('/api/admin/push');
      if (!publicKey) return;
      const { pushManager } = await navigator.serviceWorker.ready;
      const subscription = await pushManager.getSubscription();
      if (subscription) await save(subscription); // whoever is logged in now gets the alerts
      if (!current) return;
      setSetup({ publicKey, pushManager });
      setOn(Boolean(subscription));
    };
    find().catch(() => {}); // the button is missing then, and the next visit tries again
    return () => { current = false; };
  }, [wanted]);

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      if (on) {
        await stopAlerts();
        setOn(false);
      } else if ((await Notification.requestPermission()) !== 'granted') {
        setProblem('This browser blocks notifications from the dashboard. Allow them in the settings of the browser or phone.');
      } else {
        const subscription = await setup.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(setup.publicKey) });
        try {
          await save(subscription);
        } catch (error) {
          await subscription.unsubscribe(); // or the button would promise alerts that never come
          throw error;
        }
        setOn(true);
      }
    } catch (error) {
      setProblem(error.code ? error.message : 'Alerts could not be turned on. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return { available: Boolean(setup), on, busy, problem, toggle };
}
