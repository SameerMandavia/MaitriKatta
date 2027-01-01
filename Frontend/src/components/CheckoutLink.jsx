import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { usePhoneCode } from '../hooks/usePhoneCode.js';
import { formatPaise } from '../lib/format.js';
import { AuthChoice } from './AuthTabs.jsx';
import ForgotLink from './ForgotLink.jsx';
import LoginForm from './LoginForm.jsx';
import SignUpForm from './SignUpForm.jsx';

const CHECKOUT = '/checkout';

/** Opens over the cart, so that it stays in sight. Goes on to checkout as soon as the customer is logged in. */
function LoginSheet({ subtotal, onClose }) {
  const { user } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [choice, setChoice] = useState('login');
  const code = usePhoneCode('SIGN_UP');
  const id = useId();
  const ref = useRef(null);
  const titleRef = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '');
    titleRef.current.focus(); // not a field: on phones the keyboard would cover half of this
  }, []);
  useEffect(() => {
    if (user) navigate(CHECKOUT);
  }, [user, navigate]);
  const close = () => {
    ref.current.close?.(); // gives the focus back
    onClose();
  };
  const checking = choice === 'signup' && code.sentTo;

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="sheet-in mt-auto mb-0 max-h-[calc(100dvh-2rem)] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[2rem] bg-white p-5 pb-8 text-coal shadow-soft backdrop:bg-coal/60 sm:m-auto sm:w-[30rem] sm:rounded-[2rem] sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 ref={titleRef} id={id} tabIndex={-1} className="pt-1.5 text-3xl leading-none font-extrabold outline-none">{checking ? 'Check your phone' : 'Almost there'}</h2>
        <button type="button" aria-label="Close" onClick={close} className="-mt-1 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-peach"><X aria-hidden="true" className="size-6" /></button>
      </div>
      <p className="mt-1 mb-5 text-lg">{count === 1 ? `Your dish (${formatPaise(subtotal)}) is waiting.` : `Your ${count} dishes (${formatPaise(subtotal)}) are waiting.`}</p>
      {!checking && <AuthChoice value={choice} onChange={setChoice} />}
      {choice === 'login' ? <LoginForm><ForgotLink state={{ from: CHECKOUT }} /></LoginForm> : <SignUpForm code={code} />}
    </dialog>
  );
}

/** The way to checkout, drawn by `as`. Visitors log in or sign up first, without leaving the page. */
export default function CheckoutLink({ as: Control, subtotal, ...props }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const onClick = (event) => {
    if (user !== null || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOpen(true);
  };
  return (
    <>
      <Control to={CHECKOUT} onClick={onClick} {...props} />
      {open && <LoginSheet subtotal={subtotal} onClose={() => setOpen(false)} />}
    </>
  );
}
