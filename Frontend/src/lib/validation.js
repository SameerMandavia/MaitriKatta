export const PHONE_ERROR = 'Enter a valid 10-digit Indian mobile number.';

export const isIndianMobile = (phone) => /^(\+?91|0)?[6-9]\d{9}$/.test(phone.replace(/[\s()-]/g, ''));
