import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { CartProvider } from './context/CartContext';
import { Layout } from './components/layout/Layout';
import { SeoHead } from './components/seo/SeoHead';
import { HomePage } from './pages/HomePage';
import { BookServicePage } from './pages/BookServicePage';
import { PartsPage } from './pages/PartsPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { MyOrdersPage } from './pages/MyOrdersPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AdminAuthProvider } from './admin/AdminAuthContext';
import { ToastProvider } from './admin/components/Toast';
import { ProtectedRoute } from './admin/components/ProtectedRoute';
import { AdminLayout } from './admin/components/AdminLayout';
import { DashboardPage } from './admin/pages/DashboardPage';
import { BookingsPage } from './admin/pages/BookingsPage';
import { OrdersPage } from './admin/pages/OrdersPage';
import { ProductsPage } from './admin/pages/ProductsPage';
import { SettingsPage } from './admin/pages/SettingsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function AdminRouter() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="login" element={<Navigate to="/login" replace />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>
      </Routes>
    </ToastProvider>
  );
}

export function AppShell() {
  return (
    <MotionConfig reducedMotion="user">
      <AdminAuthProvider>
        <CartProvider>
          <ScrollToTop />
          <SeoHead />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/*" element={<AdminRouter />} />
            <Route
              path="*"
              element={
                <Layout>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/book-service" element={<BookServicePage />} />
                    <Route path="/spare-parts" element={<PartsPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/my-orders" element={<MyOrdersPage />} />
                    <Route path="/track" element={<Navigate to="/my-orders" replace />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Layout>
              }
            />
          </Routes>
        </CartProvider>
      </AdminAuthProvider>
    </MotionConfig>
  );
}
