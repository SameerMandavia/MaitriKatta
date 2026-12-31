import '@fontsource-variable/baloo-2';
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import '@fontsource/mukta/700.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { SiteProvider } from './context/SiteContext.jsx';
import { watchForProblems } from './lib/problems.js';
import { routes } from './routes.jsx';

watchForProblems();

// The tags for visitors that do not run scripts. From here on each page has its own.
document.querySelectorAll('head [data-default]').forEach((tag) => tag.remove());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SiteProvider>
      <AuthProvider>
        <CartProvider>
          <RouterProvider router={createBrowserRouter(routes)} />
        </CartProvider>
      </AuthProvider>
    </SiteProvider>
  </StrictMode>,
);
