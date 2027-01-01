import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLive } from '../hooks/useLive.js';
import { formatPaise } from '../lib/format.js';
import { isOffice } from '../lib/roles.js';
import { showToast } from '../lib/toast.js';
import { allowSound, playNewOrderSound } from './newOrderSound.js';

export const OPEN_STATUSES = ['PLACED', 'PREPARING', 'OUT_FOR_DELIVERY'];
const PATH = `/api/admin/orders?${OPEN_STATUSES.map((status) => `status=${status}`).join('&')}&sort=id,asc&size=100`;
const SOUND_KEY = 'mk_order_sound';
const RING_AGAIN_MS = 8_000;

const OpenOrders = createContext(null);

/** Remembers on this device whether new orders should ring. */
function useSound() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let wanted = false;
    try {
      wanted = localStorage.getItem(SOUND_KEY) === '1';
    } catch {
      // Storage is blocked: it is asked for on each visit
    }
    if (!wanted) return undefined;
    // Browsers stay silent until the page is used, so the first tap anywhere switches the sound back on
    const wake = async (event) => {
      document.removeEventListener('click', wake, true);
      if (event.target.closest('[data-sound]')) return; // that button does it by itself
      await allowSound();
      setOn(true);
    };
    document.addEventListener('click', wake, true);
    return () => document.removeEventListener('click', wake, true);
  }, []);

  const toggle = async () => {
    if (!on) {
      await allowSound();
      playNewOrderSound();
    }
    setOn(!on);
    try {
      localStorage.setItem(SOUND_KEY, on ? '0' : '1');
    } catch {
      // Remembered for this visit only
    }
  };
  return [on, toggle];
}

/** Rings for a new order until somebody touches the dashboard. Returns whether it is ringing, and how to start it. */
function useRinging() {
  const [ringing, setRinging] = useState(false);
  useEffect(() => {
    if (!ringing) return undefined;
    playNewOrderSound();
    const timer = setInterval(playNewOrderSound, RING_AGAIN_MS);
    const stop = () => setRinging(false);
    document.addEventListener('pointerdown', stop, true);
    document.addEventListener('keydown', stop, true);
    return () => {
      clearInterval(timer);
      document.removeEventListener('pointerdown', stop, true);
      document.removeEventListener('keydown', stop, true);
    };
  }, [ringing]);
  return [ringing, setRinging];
}

/** Tells the owner when something new went wrong on the website or the server. */
function useProblemToast(problems) {
  const before = useRef(null);
  useEffect(() => {
    if (problems === undefined) return;
    if (before.current !== null && problems > before.current) showToast({ about: 'problem', stay: true, text: 'Something went wrong on the website.', link: { to: '/admin/settings/problems', label: 'See it' } });
    before.current = problems;
  }, [problems]);
}

/** Follows the orders in progress, and what else waits, on every page of the dashboard. Tells about new orders by sound and message. */
export function OpenOrdersProvider({ children }) {
  const { user } = useAuth();
  const live = useLive(PATH);
  const overview = useLive(isOffice(user) ? '/api/admin/overview' : null);
  const rider = user.role === 'DELIVERY';
  const arriving = rider ? 'OUT_FOR_DELIVERY' : 'PLACED'; // what is new for this person
  const orders = live.data?.items;
  const [sound, toggleSound] = useSound();
  const [ringing, setRinging] = useRinging();
  const { pathname } = useLocation();
  const seen = useRef(null);
  const [fresh, setFresh] = useState([]);

  // The board shows new orders by itself
  const quiet = useRef(false);
  quiet.current = pathname === '/admin/orders';
  const soundRef = useRef(sound);
  soundRef.current = sound;

  useEffect(() => {
    if (!orders) return;
    const placed = orders.filter((order) => order.status === arriving);
    // Nothing is new on the first load
    const arrived = seen.current ? placed.filter((order) => !seen.current.has(order.orderNumber)) : [];
    seen.current = new Set([...(seen.current ?? []), ...placed.map((order) => order.orderNumber)]);
    if (arrived.length === 0) return;
    setFresh((old) => [...old, ...arrived.map((order) => order.orderNumber)]);
    if (soundRef.current) setRinging(true);
    if (quiet.current) return;
    const [{ orderNumber, totalPaise, items }] = arrived;
    const dishes = items.reduce((sum, { quantity }) => sum + quantity, 0);
    showToast(
      arrived.length === 1
        ? { about: 'new-order', stay: true, text: `${rider ? 'To deliver' : 'New order'}: ${dishes} ${dishes === 1 ? 'dish' : 'dishes'}, ${formatPaise(totalPaise)}`, link: { to: `/admin/orders/${orderNumber}`, label: 'Open' } }
        : { about: 'new-order', stay: true, text: `${arrived.length} ${rider ? 'orders to deliver' : 'new orders'}`, link: { to: '/admin/orders', label: 'Open' } },
    );
  }, [orders, setRinging, arriving, rider]);

  const waiting = orders?.filter((order) => order.status === arriving).length ?? 0;
  useProblemToast(overview.data?.problems);
  useEffect(() => {
    if (waiting === 0) setRinging(false); // taken care of on another device
  }, [waiting, setRinging]);
  return <OpenOrders value={{ ...live, overview, waiting, fresh: waiting ? fresh : [], sound, toggleSound, ringing }}>{children}</OpenOrders>;
}

export const useOpenOrders = () => useContext(OpenOrders);
