import './App.css';
import { useEffect } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { pagesConfig } from './pages.config';
import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import SubscriptionGate from '@/components/SubscriptionGate';
import PageTransition from '@/components/layout/PageTransition';
import PullToRefresh from '@/components/layout/PullToRefresh';
import BottomTabBar from '@/components/layout/BottomTabBar';
import CarerView from '@/pages/CarerView';
import EmergencyQRPage from '@/pages/EmergencyQRPage';

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : () => null;

const LayoutWrapper = ({ children, currentPageName }) =>
  Layout ? <Layout currentPageName={currentPageName}>{children}</Layout> : <>{children}</>;

const AuthenticatedApp = () => {
  const { isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ background: 'rgb(10,14,39)' }}>
        <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <SubscriptionGate>
      <div className="flex flex-col h-full">
        <PullToRefresh onRefresh={() => window.location.reload()}>
          <PageTransition>
            <Routes>
              <Route path="/" element={<LayoutWrapper currentPageName={mainPageKey}><MainPage /></LayoutWrapper>} />
              {Object.entries(Pages).map(([path, Page]) => (
                <Route
                  key={path}
                  path={`/${path}`}
                  element={<LayoutWrapper currentPageName={path}><Page /></LayoutWrapper>}
                />
              ))}
              <Route path="*" element={<PageNotFound />} />
            </Routes>
          </PageTransition>
        </PullToRefresh>
        <BottomTabBar />
      </div>
    </SubscriptionGate>
  );
};

function AppRoutes() {
  const location = useLocation();
  // Routes that render completely standalone — no layout, no auth, no tab bar
  const isStandalone = location.pathname.startsWith('/carer/') || location.pathname.startsWith('/emergency/');

  if (isStandalone) {
    return (
      <Routes>
        <Route path="/carer/:token" element={<CarerView />} />
        <Route path="/emergency/:token" element={<EmergencyQRPage />} />
      </Routes>
    );
  }

  return (
    <AuthProvider>
      <AuthenticatedApp />
      <Toaster />
    </AuthProvider>
  );
}

function App() {
  useEffect(() => {
    const applyTheme = (e) => {
      document.documentElement.classList.toggle('dark', e.matches);
    };
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    applyTheme(mq);
    return () => mq.removeEventListener('change', applyTheme);
  }, []);

  return (
    <QueryClientProvider client={queryClientInstance}>
      <Router>
        <AppRoutes />
      </Router>
    </QueryClientProvider>
  );
}

export default App;
