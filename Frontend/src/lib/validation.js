export const PHONE_ERROR = 'Enter a valid 10-digit Indian mobile number.';

export const isIndianMobile = (phone) => /^(\+?91|0)?[6-9]\d{9}$/.test(phone.replace(/[\s()-]/g, ''));

export const CODE_ERROR = 'Enter the 6 digits from the message.';

export const isCode = (code) => /^\d{6}$/.test(code.replace(/\s/g, ''));

const MOST_BYTES = 72; // the server cannot tell passwords apart after that. Hindi letters take three each

/** What is wrong with a new password, if anything. */
export function newPasswordError(password, least = 8) {
  if (password.length < least) return `Use at least ${least} characters.`;
  if (new TextEncoder().encode(password).length > MOST_BYTES) return 'This password is too long. Use a shorter one.';
  return undefined;
}
