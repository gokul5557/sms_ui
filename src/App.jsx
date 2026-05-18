import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Toaster } from 'react-hot-toast';

import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Contacts from './pages/Contacts';
import Groups from './pages/Groups';
import Templates from './pages/Templates';
import Clients from './pages/Clients';

const AnimatedRoutes = () => {
  const location = useLocation();
  const [userInfo, setUserInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/method/sms.sms.signin.api.get_user_info')
      .then(res => res.json())
      .then(data => {
        if (data.message) {
          setUserInfo(data.message);
        }
      })
      .catch(err => console.error('Not logged in'))
      .finally(() => setLoading(false));
  }, [location.pathname]);

  if (loading) {
    return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>;
  }

  // Protected Route Wrapper
  const ProtectedRoute = ({ children }) => {
    if (!userInfo) {
      return <Navigate to="/login" replace />;
    }
    return <Layout userInfo={userInfo}>{children}</Layout>;
  };

  const isSuperAdmin = userInfo?.is_super_admin;

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Auth Routes */}
        <Route path="/login" element={userInfo ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
        <Route path="/signup" element={userInfo ? <Navigate to="/dashboard" replace /> : <SignupPage />} />
        
        {/* Protected Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        
        {/* Client Routes */}
        {!isSuperAdmin && (
          <>
            <Route path="/contacts" element={<ProtectedRoute><Contacts /></ProtectedRoute>} />
            <Route path="/groups" element={<ProtectedRoute><Groups /></ProtectedRoute>} />
            <Route path="/templates" element={<ProtectedRoute><Templates /></ProtectedRoute>} />
          </>
        )}
        
        {/* Super Admin Routes */}
        {isSuperAdmin && (
          <Route path="/clients" element={<ProtectedRoute><Clients /></ProtectedRoute>} />
        )}

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Toaster 
        position="top-center" 
        toastOptions={{
          style: {
            background: 'var(--bg-card)',
            color: 'var(--text-main)',
            border: '1px solid var(--border)',
            backdropFilter: 'var(--glass)'
          }
        }} 
      />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

export default App;
