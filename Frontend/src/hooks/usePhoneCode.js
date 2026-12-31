import { useEffect, useRef, useState } from 'react';
import { useSite } from '../context/SiteContext.jsx';
import { api } from '../lib/api.js';
import { robotCheck } from '../lib/robotCheck.js';

const AGAIN_AFTER_S = 30;

/**
 * Asks for a code by text message. `sentTo` is the number it went to, and `wait` the seconds until another is allowed.
 * Attach `robotRef` to an empty element: some visitors get a box to tick there.
 */
export function usePhoneCode(purpose) {
  const { settings } = useSite();
  const [sentTo, setSentTo] = useState(null);
  const [wait, setWait] = useState(0);
  const latest = useRef(null);
  const robotRef = useRef(null);

  useEffect(() => {
    if (wait === 0) return undefined;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const send = async (phone) => {
    // Somebody who went back to correct something else still has a fresh code
    if (wait === 0 || latest.current !== phone) {
      const robotToken = settings?.robotCheckKey ? await robotCheck(robotRef.current, settings.robotCheckKey) : undefined;
      await api.post('/api/auth/codes', { phone, purpose, robotToken });
      latest.current = phone;
      setWait(AGAIN_AFTER_S);
    }
    setSentTo(phone);
  };
  return { sentTo, wait, send, robotRef, goBack: () => setSentTo(null) };
}
