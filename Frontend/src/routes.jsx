import { Navigate, Outlet } from 'react-router-dom';
import { DishPhotosProvider } from './components/DishPlate.jsx';
import Layout from './components/Layout.jsx';
import RequireCustomer from './components/RequireCustomer.jsx';
import CartPage from './pages/CartPage.jsx';
import CrashPage from './pages/CrashPage.jsx';
import HomePage from './pages/HomePage.jsx';
import MenuPage from './pages/MenuPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

/**
 * Pages are separate downloads, so that customers never fetch the dashboard, and see the first page sooner. The
 * homepage, the menu and the cart come with the first download, because everybody opens them.
 */
const page = (load) => async () => ({ Component: (await load()).default });

const Waiting = () => <div aria-busy="true" aria-label="Loading" />;

export const routes = [
  {
    path: 'admin',
    lazy: page(() => import('./admin/AdminLayout.jsx')),
    HydrateFallback: Waiting,
    errorElement: <CrashPage />,
    children: [
      { index: true, element: <Navigate to="/admin/overview" replace /> },
      { path: 'overview', lazy: page(() => import('./admin/OverviewPage.jsx')) },
      { path: 'messages', lazy: page(() => import('./admin/MessagesPage.jsx')) },
      { path: 'customers', lazy: page(() => import('./admin/CustomersPage.jsx')) },
      { path: 'customers/:customerId', lazy: page(() => import('./admin/CustomerPage.jsx')) },
      { path: 'orders', lazy: page(() => import('./admin/LiveOrdersPage.jsx')) },
      { path: 'orders/all', lazy: page(() => import('./admin/AllOrdersPage.jsx')) },
      { path: 'orders/new', lazy: page(() => import('./admin/PhoneOrderPage.jsx')) },
      { path: 'menu', lazy: page(() => import('./admin/MenuBoardPage.jsx')) },
      { path: 'menu/new', lazy: page(() => import('./admin/DishPage.jsx')) },
      { path: 'menu/categories', lazy: page(() => import('./admin/CategoriesPage.jsx')) },
      { path: 'menu/stock', lazy: page(() => import('./admin/StockHistoryPage.jsx')) },
      { path: 'menu/:dishId', lazy: page(() => import('./admin/DishPage.jsx')) },
      { path: 'offers', lazy: page(() => import('./admin/OffersPage.jsx')) },
      { path: 'offers/new', lazy: page(() => import('./admin/OfferPage.jsx')) },
      { path: 'offers/:offerId', lazy: page(() => import('./admin/OfferPage.jsx')) },
      { path: 'offers/codes/new', lazy: page(() => import('./admin/PromoCodePage.jsx')) },
      { path: 'offers/codes/:codeId', lazy: page(() => import('./admin/PromoCodePage.jsx')) },
      { path: 'reviews', lazy: page(() => import('./admin/ReviewsPage.jsx')) },
      { path: 'reviews/quotes', lazy: page(() => import('./admin/QuotesPage.jsx')) },
      { path: 'settings', element: <Navigate to="/admin/settings/hours" replace /> },
      { path: 'settings/hours', lazy: page(() => import('./admin/HoursPage.jsx')) },
      { path: 'settings/delivery', lazy: page(() => import('./admin/DeliveryPage.jsx')) },
      { path: 'settings/restaurant', lazy: page(() => import('./admin/RestaurantPage.jsx')) },
      { path: 'settings/website', lazy: page(() => import('./admin/WebsitePage.jsx')) },
      { path: 'settings/closed', lazy: page(() => import('./admin/ClosedPage.jsx')) },
      { path: 'settings/backups', lazy: page(() => import('./admin/BackupsPage.jsx')) },
      { path: 'settings/policies', lazy: page(() => import('./admin/PoliciesPage.jsx')) },
      { path: 'settings/policies/:slug', lazy: page(() => import('./admin/PolicyEditPage.jsx')) },
      { path: 'settings/staff', lazy: page(() => import('./admin/StaffPage.jsx')) },
      { path: 'settings/problems', lazy: page(() => import('./admin/ProblemsPage.jsx')) },
      { path: 'settings/activity', lazy: page(() => import('./admin/ActivityPage.jsx')) },
      { path: 'orders/:orderNumber', lazy: page(() => import('./admin/OrderDetailPage.jsx')) },
      { path: 'orders/:orderNumber/ticket', lazy: page(() => import('./admin/TicketPage.jsx')) },
      { path: 'orders/:orderNumber/bill', lazy: page(() => import('./admin/AdminBillPage.jsx')) },
    ],
  },
  {
    element: <Layout />,
    HydrateFallback: Waiting,
    errorElement: <CrashPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'menu', element: <MenuPage /> },
      { path: 'cart', element: <CartPage /> },
      { path: 'login', lazy: page(() => import('./pages/LoginPage.jsx')) },
      { path: 'signup', lazy: page(() => import('./pages/LoginPage.jsx')) },
      { path: 'reset-password', lazy: page(() => import('./pages/ResetPasswordPage.jsx')) },
      {
        element: <RequireCustomer />,
        children: [
          { path: 'checkout', lazy: page(() => import('./pages/CheckoutPage.jsx')) },
          {
            path: 'profile',
            element: <DishPhotosProvider><Outlet /></DishPhotosProvider>,
            children: [{ index: true, lazy: page(() => import('./pages/ProfilePage.jsx')) }],
          },
          {
            path: 'orders',
            element: <DishPhotosProvider><Outlet /></DishPhotosProvider>,
            children: [
              { index: true, lazy: page(() => import('./pages/MyOrdersPage.jsx')) },
              { path: ':orderNumber', lazy: page(() => import('./pages/OrderPage.jsx')) },
              { path: ':orderNumber/bill', lazy: page(() => import('./pages/BillPage.jsx')) },
            ],
          },
        ],
      },
      { path: 'account-deleted', lazy: page(() => import('./pages/AccountDeletedPage.jsx')) },
      { path: 'policies/:slug', lazy: page(() => import('./pages/PolicyPage.jsx')) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
