const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 });
const rupeesAndPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

/** 24900 becomes "₹249" and 24950 becomes "₹249.50". */
export function formatPaise(paise) {
  return (paise % 100 === 0 ? rupees : rupeesAndPaise).format(paise / 100);
}

/** "0.50" becomes "0.5 km". */
export function formatDistance(km) {
  return `${Number(km)} km`;
}

/** "+919812345678" becomes "+91 98123 45678". */
export function formatPhone(phone) {
  return phone.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');
}

/** "18:30" becomes "6:30 pm". */
export function formatTime(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'am' : 'pm'}`;
}

/** Always in the restaurant's time zone, wherever the visitor is. */
export function formatDateTime(isoTime) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(isoTime));
}

/** Such as "31 Dec, 5:05 pm". */
export function formatStamp(isoTime) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(isoTime));
}

/** Such as "5:05 pm". */
export function formatClock(time) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(
    new Date(time),
  );
}

export function formatDate(isoDateOrTime) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long' }).format(
    new Date(isoDateOrTime),
  );
}

/** Such as "4 Jan 2027". */
export function formatDay(isoDateOrTime) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(isoDateOrTime),
  );
}
