import { lazy, Suspense, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import ChatbotWidget from '../components/chatbot/ChatbotWidget';
import PwaStatusBar from '../components/common/PwaStatusBar';
import ToastBanner from '../components/common/ToastBanner';
import WhatsAppButton from '../components/common/WhatsAppButton';
import Footer from '../components/footer/Footer';
import Navbar from '../components/navbar/Navbar';
import ProductCardSkeleton from '../components/products/ProductCardSkeleton';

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
    <div aria-busy="true" aria-label="Loading studio view" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3 border-b border-slate-rim pb-8">
        <div className="shimmer-porcelain h-3 w-36 rounded-full" />
        <div className="shimmer-porcelain h-10 w-72 max-w-full rounded-xl sm:w-96" />
        <div className="shimmer-porcelain h-4 w-full max-w-xl rounded" />
      </div>

      <div className="mt-10 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <ProductCardSkeleton key={idx} />
        ))}
      </div>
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
      <main className="flex-1 pt-[60px] sm:pt-[64px]">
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
