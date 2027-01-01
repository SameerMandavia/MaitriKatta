import { useState } from 'react';
import { useSite } from '../context/SiteContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { useUnsaved } from '../hooks/useUnsaved.js';
import { api } from '../lib/api.js';
import { paise, rupees } from '../lib/money.js';

const isNumber = (text) => /^\d+(\.\d+)?$/.test(text.trim());

/**
 * How a setting is shown in a text box, and turned back into what the server takes. `write` returns the
 * settings to change, or null when the text makes no sense.
 */
const KINDS = {
  text: { read: (settings, name) => settings[name] ?? '', write: (text, name) => ({ [name]: text }) },
  /** Something with a control of its own, as JSON, so that it can be compared. */
  list: { read: (settings, name) => JSON.stringify(settings[name] ?? []), write: (text, name) => ({ [name]: JSON.parse(text) }) },
  number: {
    read: (settings, name) => String(settings[name]),
    write: (text, name) => (isNumber(text) ? { [name]: Number(text) } : null),
    problem: 'Enter a number.',
  },
  rupees: {
    read: (settings, name) => rupees(settings[name]),
    write: (text, name) => (Number.isNaN(paise(text)) ? null : { [name]: paise(text) }),
    problem: 'Enter an amount in rupees, such as 10 or 10.50.',
  },
  // Two settings in one box, the way Google Maps copies them
  location: {
    read: ({ restaurantLatitude: lat, restaurantLongitude: lng }) => (lat === null ? '' : `${lat}, ${lng}`),
    write: (text) => {
      if (!text.trim()) return { restaurantLatitude: null, restaurantLongitude: null };
      const parts = text.split(',');
      if (parts.length !== 2 || !parts.every(isNumber)) return null;
      const [restaurantLatitude, restaurantLongitude] = parts.map((part) => Number(Number(part).toFixed(6)));
      return { restaurantLatitude, restaurantLongitude };
    },
    problem: 'Enter two numbers with a comma between them, such as 18.5204, 73.8567.',
  },
};

/** Saves some settings, and makes the rest of the site use them. */
export function useSaveSettings(showErrors) {
  const { retry } = useSite();
  const { run, ...request } = useRequest(showErrors);
  const save = (changes) => run(async () => {
    await api.patch('/api/admin/settings', changes);
    retry();
  });
  return { ...request, save };
}

/** A form for `fields`, which maps setting names to a kind of text box. */
export function useSettingsForm(settings, fields) {
  const [first] = useState(() => Object.fromEntries(Object.entries(fields).map(([name, kind]) => [name, KINDS[kind].read(settings, name)])));
  const [savedValues, setSavedValues] = useState(first);
  const { values, formRef, showErrors, field } = useForm(first);
  const { busy, failure, save } = useSaveSettings(({ restaurantLongitude, ...errors } = {}) =>
    showErrors(restaurantLongitude ? { restaurantLatitude: restaurantLongitude, ...errors } : errors));
  const dirty = Object.keys(fields).some((name) => values[name] !== savedValues[name]);
  useUnsaved(dirty);

  const submit = async (event) => {
    event.preventDefault();
    const changes = {};
    const errors = {};
    for (const [name, kind] of Object.entries(fields)) {
      const change = KINDS[kind].write(values[name], name);
      if (change) Object.assign(changes, change);
      else errors[name] = KINDS[kind].problem;
    }
    if (showErrors(errors) && (await save(changes))) setSavedValues({ ...values });
  };
  return { values, formRef, field, submit, bar: { dirty, busy, failure, saved: savedValues !== first } };
}
