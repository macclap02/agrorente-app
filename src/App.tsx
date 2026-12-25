import React, { useEffect, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider';
import { useAuth } from './context/AuthContext';
import LoadingScreen from './components/LoadingScreen';
import SplashPreloader from './components/SplashPreloader';
import AuthGuard from './components/AuthGuard';
import Navbar from './components/Navbar';
import FixedBottomNavigation from './components/FixedBottomNavigation';
import ScrollToTop from './components/ScrollToTop';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Leaf, Sprout, Calculator, Users, BookOpen, ArrowLeft, Layers } from 'lucide-react';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from './context/ThemeContext';
import { CountryPackProvider } from './context/CountryPackContext';
import Footer from './components/Footer';

const Home = React.lazy(() => import('./pages/Home'));
const CulturesListPage = React.lazy(() => import('./pages/Cultures'));
const CultureDetailPage = React.lazy(() => import('./pages/Cultures').then(module => ({ default: module.CultureDetailPage })));
const Simulator = React.lazy(() => import('./pages/Simulator'));
const Directory = React.lazy(() => import('./pages/Directory'));
const Articles = React.lazy(() => import('./pages/Articles'));
const ArticleDetail = React.lazy(() => import('./pages/ArticleDetail'));
const Premium = React.lazy(() => import('./pages/Premium'));
const LoginForm = React.lazy(() => import('./components/auth/LoginForm'));
const SignupForm = React.lazy(() => import('./components/auth/SignupForm'));
const ResetPassword = React.lazy(() => import('./components/auth/ResetPassword'));
const OrganizationDetail = React.lazy(() => import('./pages/OrganizationDetail'));
const RegisterOrganization = React.lazy(() => import('./pages/RegisterOrganization'));
const Profile = React.lazy(() => import('./pages/MyWorkspace'));
const TransmissionAccess = React.lazy(() => import('./pages/TransmissionAccess'));
const PaymentSuccess = React.lazy(() => import('./pages/PaymentSuccess'));
const PaymentTest = React.lazy(() => import('./components/PaymentTest'));
const EquipmentInvestment = React.lazy(() => import('./pages/EquipmentInvestment'));
const TrustVerificationPage = React.lazy(() => import('./pages/TrustVerificationPage'));

const InlineRouteFallback = () => (
  <div className="min-h-[50vh] flex items-center justify-center">
    <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" aria-label="Chargement" />
  </div>
);

const NotFoundPage = () => (
  <div className="max-w-xl mx-auto py-20 text-center space-y-6">
    <p className="text-sm font-black uppercase tracking-widest text-emerald-600">Erreur 404</p>
    <h1 className="text-4xl font-black text-slate-900 dark:text-white">Page introuvable</h1>
    <p className="text-slate-600 dark:text-slate-400">
      Le lien demandé n'existe pas ou a été déplacé. Revenez à l'accueil ou lancez directement le simulateur.
    </p>
    <div className="flex flex-wrap justify-center gap-3 pt-2">
      <Link to="/" className="btn-secondary inline-flex items-center gap-2">
        <ArrowLeft className="h-4 w-4" />
        Retour à l'accueil
      </Link>
      <Link to="/simulator" className="btn-primary inline-flex items-center gap-2">
        <Calculator className="h-4 w-4" />
        Ouvrir le simulateur
      </Link>
    </div>
  </div>
);

const AppContent = () => {
  const { loading: authLoading } = useAuth();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  if (authLoading) {
    return <LoadingScreen />;
  }

  const navItems = [
    { path: '/parcellage', label: 'Parcellage', icon: Layers },
    { path: '/simulator', label: 'Simulateur', icon: Calculator },
    { path: '/cultures', label: 'Cultures', icon: Sprout },
    { path: '/profiles', label: 'Mes Terrains', icon: Leaf, requireAuth: true },
    { path: '/directory', label: 'Annuaire', icon: Users },
    { path: '/articles', label: 'Guides', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen transition-colors duration-300 dark:bg-slate-950">
      <SplashPreloader />
      <ScrollToTop />
      <Navbar items={navItems} />
      <div className="container mx-auto px-4 py-8 pb-32 lg:pb-8">
        <Suspense fallback={<InlineRouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/equipment-investment" element={<EquipmentInvestment />} />
            <Route
              path="/profiles"
              element={
                <AuthGuard>
                  <Profile initialTab="parcels" />
                </AuthGuard>
              }
            />
            <Route path="/cultures" element={<CulturesListPage />} />
            <Route path="/cultures/:id" element={<CultureDetailPage />} />
            <Route path="/parcellage" element={<Simulator forcedMode="multicrop" />} />
            <Route path="/simulator" element={<Simulator />} />
            <Route path="/directory" element={<Directory />} />
            <Route path="/directory/register" element={<RegisterOrganization />} />
            <Route path="/directory/:id" element={<OrganizationDetail />} />
            <Route path="/articles" element={<Articles />} />
            <Route path="/articles/:id" element={<ArticleDetail />} />
            <Route path="/simulations" element={<AuthGuard><Profile initialTab="parcels" /></AuthGuard>} />
            <Route path="/profile" element={<AuthGuard><Profile initialTab="parcels" /></AuthGuard>} />
            <Route path="/transmission" element={<TransmissionAccess />} />
            <Route path="/verify" element={<TrustVerificationPage />} />
            <Route path="/premium" element={<Premium />} />
            <Route path="/payment-success" element={<AuthGuard><PaymentSuccess /></AuthGuard>} />
            {import.meta.env.DEV && (
              <Route path="/test-payment" element={<AuthGuard><PaymentTest /></AuthGuard>} />
            )}
            <Route path="/login" element={<LoginForm />} />
            <Route path="/signup" element={<SignupForm />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
      <FixedBottomNavigation />
    </div>
  );
};

const App = () => {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <CountryPackProvider>
          <AuthProvider>
            <ErrorBoundary>
              <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <AppContent />
              </Router>
            </ErrorBoundary>
          </AuthProvider>
        </CountryPackProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
};

export default App;
