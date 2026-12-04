import { lazy, Suspense, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import ChatbotWidget from '../components/chatbot/ChatbotWidget';
import PwaStatusBar from '../components/common/PwaStatusBar';
import ToastBanner from '../components/common/ToastBanner';
import WhatsAppButton from '../components/common/WhatsAppButton';
import Footer from '../components/footer/Footer';
import Navbar from '../components/navbar/Navbar';

const HomePage = lazy(() => import('../pages/Home/HomePage'));

const ProductsPage = lazy(() => import('../pages/Products/ProductsPage'));
const ProductDetailsPage = lazy(() => import('../pages/ProductDetails/ProductDetailsPage'));
const AboutPage = lazy(() => import('../pages/About/AboutPage'));
const BookMeetingPage = lazy(() => import('../pages/BookMeeting/BookMeetingPage'));
const AdminLoginPage = lazy(() => import('../pages/Admin/AdminLoginPage'));
const AdminLayout = lazy(() => import('../pages/Admin/AdminLayout'));
const AdminDashboardPage = lazy(() => import('../pages/Admin/AdminDashboardPage'));
const AdminProductsPage = lazy(() => import('../pages/Admin/AdminProductsPage'));
const AdminProductFormPage = lazy(() => import('../pages/Admin/AdminProductFormPage'));
const AdminMeetingsPage = lazy(() => import('../pages/Admin/AdminMeetingsPage'));
const AdminSettingsPage = lazy(() => import('../pages/Admin/AdminSettingsPage'));

function RouteLoader() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center bg-porcelain-light px-4 text-sm text-cobalt-ink-muted">
      Loading studio view...
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function DocumentTitleSync() {
  const companyName = useSelector((state) => state.ui.siteSettings.companyName);
  const tagline = useSelector((state) => state.ui.siteSettings.tagline);

  useEffect(() => {
    document.title = tagline ? `${companyName} — ${tagline}` : companyName;
  }, [companyName, tagline]);

  return null;
}

function CustomerLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-porcelain-light text-cobalt-ink">
      <Navbar />
      <main className="flex-1 pt-[68px] sm:pt-[72px]">
        <PwaStatusBar />
        <Outlet />
      </main>
      <Footer />
      <ChatbotWidget />
      <WhatsAppButton />
    </div>
  );
}

function RequireAdmin({ children }) {
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

export default function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <DocumentTitleSync />
      <ToastBanner />
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:id" element={<ProductDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/book-meeting" element={<BookMeetingPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
          </Route>

          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminLayout />
              </RequireAdmin>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/add" element={<AdminProductFormPage />} />
            <Route path="products/edit/:id" element={<AdminProductFormPage />} />
            <Route path="meetings" element={<AdminMeetingsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
