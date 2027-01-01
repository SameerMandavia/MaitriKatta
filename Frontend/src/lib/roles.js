/** What staff can be, the one with the most rights first. The server checks every request by itself; this only hides what would be refused. */
export const ROLES = {
  ADMIN: { label: 'Owner', text: 'Everything, also staff, the activity log, problems and backups.' },
  MANAGER: { label: 'Manager', text: 'Runs the restaurant: orders, menu, prices, offers, customers, sales and settings.' },
  KITCHEN: { label: 'Kitchen', text: 'Cooks orders and keeps the stock. Sees no phone numbers or addresses.' },
  DELIVERY: { label: 'Delivery', text: 'Sees only orders that are on the road, with address and phone number, and collects the cash.' },
};

export const isStaff = (user) => Boolean(user) && user.role !== 'CUSTOMER';

/** Owners and managers, who run everything around the orders too. */
export const isOffice = (user) => user?.role === 'ADMIN' || user?.role === 'MANAGER';

const OWN_LOGIN = '/admin/settings/staff';
const OWNER_ONLY = /^\/admin\/settings\/(activity|problems|backups)/;
const ONE_ORDER = /^\/admin\/orders\/(?!all$|new$)[^/]+$/;
const TICKET = /^\/admin\/orders\/[^/]+\/ticket$/;

/** Whether a page of the dashboard is for this person. */
export function mayOpen(user, path) {
  if (user.role === 'ADMIN' || path === OWN_LOGIN) return true;
  if (user.role === 'MANAGER') return !OWNER_ONLY.test(path);
  if (path === '/admin/orders' || ONE_ORDER.test(path)) return true;
  return user.role === 'KITCHEN' && (path === '/admin/menu' || TICKET.test(path));
}

/** Where somebody starts. */
export const startOf = (user) => (isOffice(user) ? '/admin/overview' : '/admin/orders');

const STEPS = { KITCHEN: ['PREPARING', 'OUT_FOR_DELIVERY'], DELIVERY: ['DELIVERED'] };

/** Whether this person moves orders to this status, and takes that step back. */
export const mayReach = (user, status) => isOffice(user) || (STEPS[user.role]?.includes(status) ?? false);
