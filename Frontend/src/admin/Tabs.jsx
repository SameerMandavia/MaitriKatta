import { NavLink } from 'react-router-dom';
import { SEGMENT, SEGMENTS } from './buttons.js';

/** Pages that belong together, next to each other. `links` are [address, words] pairs, the main page first. */
const Tabs = ({ label, links }) => (
  <nav aria-label={label} className={`${SEGMENTS} mb-6`}>
    {links.map(([to, words], i) => <NavLink key={to} end={i === 0} to={to} className={SEGMENT}>{words}</NavLink>)}
  </nav>
);

export const OrderTabs = () => <Tabs label="Orders" links={[['/admin/orders', 'Live orders'], ['/admin/orders/all', 'All orders']]} />;
export const MenuTabs = () => <Tabs label="Menu and stock" links={[['/admin/menu', 'Dishes'], ['/admin/menu/categories', 'Categories'], ['/admin/menu/stock', 'Stock history']]} />;
export const ReviewTabs = () => <Tabs label="Reviews" links={[['/admin/reviews', 'Reviews'], ['/admin/reviews/quotes', 'Homepage quotes']]} />;
