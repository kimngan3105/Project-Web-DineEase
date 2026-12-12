import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { PageSpinner } from './components/Spinner.jsx';
import { useAuth } from './context/AuthContext.jsx';
import MainLayout from './layouts/MainLayout.jsx';
import StaffLayout from './layouts/StaffLayout.jsx';
import { STAFF_HOME } from './layouts/navConfig.js';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MenuPage from './pages/MenuPage.jsx';
import MyOrdersPage from './pages/MyOrdersPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import OrderDetailPage from './pages/OrderDetailPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ActivityPage from './pages/staff/ActivityPage.jsx';
import CashierPage from './pages/staff/CashierPage.jsx';
import CategoriesPage from './pages/staff/CategoriesPage.jsx';
import DashboardPage from './pages/staff/DashboardPage.jsx';
import KitchenPage from './pages/staff/KitchenPage.jsx';
import MenuItemsPage from './pages/staff/MenuItemsPage.jsx';
import OrdersPage from './pages/staff/OrdersPage.jsx';
import ShiftsPage from './pages/staff/ShiftsPage.jsx';
import StockPage from './pages/staff/StockPage.jsx';
import TablesPage from './pages/staff/TablesPage.jsx';
import UsersPage from './pages/staff/UsersPage.jsx';
import VouchersPage from './pages/staff/VouchersPage.jsx';

const MANAGER = ['MANAGER'];
const guard = (roles, element) => <ProtectedRoute roles={roles}>{element}</ProtectedRoute>;

function StaffIndex() {
  const { user } = useAuth();
  return user.role === 'MANAGER' ? <DashboardPage /> : <Navigate to={STAFF_HOME[user.role]} replace />;
}

export default function App() {
  const { loading } = useAuth();
  if (loading) return <PageSpinner label="Checking your session" />;

  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="menu" element={<MenuPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout" element={guard(['CUSTOMER'], <CheckoutPage />)} />
        <Route path="my-orders" element={guard(['CUSTOMER'], <MyOrdersPage />)} />
        <Route path="orders/:id" element={guard(['CUSTOMER'], <OrderDetailPage />)} />
        <Route path="profile" element={guard(null, <ProfilePage />)} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="staff" element={guard(['COOK', 'CASHIER', 'MANAGER'], <StaffLayout />)}>
        <Route index element={<StaffIndex />} />
        <Route path="kitchen" element={guard(['COOK', 'MANAGER'], <KitchenPage />)} />
        <Route path="cashier" element={guard(['CASHIER', 'MANAGER'], <CashierPage />)} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="tables" element={guard(['CASHIER', 'MANAGER'], <TablesPage />)} />
        <Route path="menu" element={guard(MANAGER, <MenuItemsPage />)} />
        <Route path="categories" element={guard(MANAGER, <CategoriesPage />)} />
        <Route path="stock" element={guard(['COOK', 'MANAGER'], <StockPage />)} />
        <Route path="vouchers" element={guard(MANAGER, <VouchersPage />)} />
        <Route path="users" element={guard(MANAGER, <UsersPage />)} />
        <Route path="shifts" element={<ShiftsPage />} />
        <Route path="activity" element={guard(MANAGER, <ActivityPage />)} />
      </Route>
    </Routes>
  );
}
