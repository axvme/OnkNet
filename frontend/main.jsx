import { createRoot } from 'react-dom/client';
import Login from './pages/admin/AdminLoginPage.jsx';
import Dashboard from './pages/admin/AdminDashboardPage.jsx';
import Stock from './pages/admin/AdminStockPage.jsx';
import Packages from './pages/admin/AdminPackagesPage.jsx';
import Settings from './pages/admin/AdminSettingsPage.jsx';
import Home from './pages/public/HomePage.jsx';
import OrderStatus from './pages/public/OrderStatusPage.jsx';
import './admin.css';
import './public.css';

const routes = { '': Home, '/admin': Dashboard, '/admin/login': Login, '/admin/stock': Stock,
  '/admin/packages': Packages, '/admin/settings': Settings };
const path = location.pathname.replace(/\/$/, '');
const Page = path.startsWith('/order/') ? OrderStatus
  : routes[path] || (() => <main>Halaman tidak ditemukan. <a href="/">Ke beranda</a></main>);
createRoot(document.getElementById('root')).render(<Page />);
