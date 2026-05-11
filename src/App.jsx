import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useUser } from './context/UserContext';
import { getSiteStatus } from './services/giveawayService';
import { AdminRoute } from './ProtectedRoute';
import Navbar from './components/Navbar';
import Loader from './components/ui/Loader';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import GiveawayView from './pages/GiveawayView';
import PublicLogs from './pages/PublicLogs';
import AdminLogin from './pages/AdminLogin';
import AdminPanel from './pages/AdminPanel';

import { useSkull } from './hooks/useSkull';

// Closure page shown for public routes when site is closed
function SiteClosedPage({ message }) {
  const skull = useSkull();
  return (
    <div className="site-closed-page">
      <div className="site-closed-content">
        <img src={skull} alt="Dark" className="closed-icon" />
        <h1>The Gates Are Closed</h1>
        <p>{message || "Dark has closed the gates. No giveaways at this time."}</p>
        <a href="/admin" className="admin-link">Admin Access</a>
      </div>
    </div>
  );
}

function AppContent() {
  const { isAdmin } = useUser();
  const [siteStatus, setSiteStatus] = useState({ loading: true, open: true, message: '' });

  useEffect(() => {
    checkSiteStatus();
  }, []);

  const checkSiteStatus = async () => {
    try {
      const result = await getSiteStatus();
      if (result.success) {
        setSiteStatus({ loading: false, open: result.siteOpen, message: result.closureMessage });
      } else {
        setSiteStatus({ loading: false, open: true, message: '' });
      }
    } catch {
      setSiteStatus({ loading: false, open: true, message: '' });
    }
  };

  if (siteStatus.loading) {
    return <Loader text="Dark is waking up..." fullscreen />;
  }

  const isClosed = !siteStatus.open && !isAdmin;

  return (
    <>
      <Navbar />
      <main className="main-content">
        <Routes>
          {/* Admin routes are ALWAYS accessible, even when site is closed */}
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/panel" element={
            <AdminRoute><AdminPanel /></AdminRoute>
          } />

          {/* Public routes - blocked when site is closed */}
          <Route path="/" element={isClosed ? <SiteClosedPage message={siteStatus.message} /> : <Home />} />
          <Route path="/login" element={isClosed ? <SiteClosedPage message={siteStatus.message} /> : <Login />} />
          <Route path="/giveaway/:id" element={isClosed ? <SiteClosedPage message={siteStatus.message} /> : <GiveawayView />} />
          <Route path="/logs" element={isClosed ? <SiteClosedPage message={siteStatus.message} /> : <PublicLogs />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
