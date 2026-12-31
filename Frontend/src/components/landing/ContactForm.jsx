import { CircleCheck, Send } from 'lucide-react';
import { useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import { isIndianMobile, PHONE_ERROR } from '../../lib/validation.js';
import { buttonClass } from '../ButtonLink.jsx';
import Field from '../Field.jsx';

const EMPTY = { name: '', phone: '', message: '' };

function validate({ name, phone, message }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Enter your name.';
  if (!isIndianMobile(phone)) errors.phone = PHONE_ERROR;
  if (!message.trim()) errors.message = 'Write a message.';
  return errors;
}

export default function ContactForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState(null);
  const [state, setState] = useState('editing'); // editing, sending or sent
  const formRef = useRef(null);

  const showErrors = (fieldErrors) => {
    setErrors(fieldErrors);
    const first = Object.keys(EMPTY).find((name) => fieldErrors[name]);
    if (first) formRef.current.elements[first].focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    setFailure(null);
    const found = validate(values);
    showErrors(found);
    if (Object.keys(found).length) return;
    setState('sending');
    try {
      await api.post('/api/contact-messages', values);
      setValues(EMPTY);
      setState('sent');
    } catch (error) {
      setState('editing');
      setFailure(error.message);
      showErrors(error.fieldErrors ?? {});
    }
  };

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  });

  return (
    <section aria-labelledby="contact-title" className="lg:grid lg:grid-cols-[5fr_7fr] lg:gap-12">
      <div className="mb-5 text-xl">
        <h3 id="contact-title" className="mb-2 text-3xl leading-none font-extrabold">Send us a message</h3>
        <p>Ask about a dish, a large order or a delivery. We will call you back.</p>
      </div>
      <div>
      <div role="status">
        {state === 'sent' && (
          <div className="rounded-3xl bg-leaf p-6 text-cream">
            <p className="flex items-center gap-2 text-xl font-bold"><CircleCheck aria-hidden="true" className="size-6 shrink-0" /> Message sent</p>
            <p>We will call you back on the number you gave us.</p>
          </div>
        )}
      </div>
      {state === 'sent' ? (
        <button type="button" onClick={() => setState('editing')} className={`${buttonClass('outline')} mt-4 cursor-pointer`}>
          Send another message
        </button>
      ) : (
        <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" autoComplete="name" maxLength={100} {...field('name')} />
          <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={20} {...field('phone')} />
          <div className="sm:col-span-2">
            <Field label="Message" as="textarea" rows={5} maxLength={2000} {...field('message')} />
          </div>
          <div className="sm:col-span-2">
            {failure && <p role="alert" className="mb-3 font-semibold text-chilli">{failure}</p>}
            <button type="submit" disabled={state === 'sending'} className={`${buttonClass()} cursor-pointer disabled:cursor-wait disabled:opacity-60`}>
              <Send aria-hidden="true" className="size-5 shrink-0" />
              {state === 'sending' ? 'Sending…' : 'Send message'}
            </button>
          </div>
        </form>
      )}
      </div>
    </section>
  );
}
