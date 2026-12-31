/** Short messages at the edge of the screen. A module, so that any code can show one. */
let toasts = [];
let nextId = 1;
const listeners = new Set();

const change = (next) => {
  toasts = next;
  listeners.forEach((listener) => listener());
};

/** `about` replaces an earlier message about the same thing. A message with `stay` waits until it is closed.
 * `notOnPhones` is for what a phone shows in another way. */
export function showToast({ about, ...toast }) {
  const rest = about ? toasts.filter((old) => old.about !== about) : toasts;
  change([...rest.slice(-2), { id: nextId++, about, ...toast }]);
}

export const closeToast = (id) => change(toasts.filter((toast) => toast.id !== id));
export const clearToasts = () => change([]);
export const currentToasts = () => toasts;
export function onToasts(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
