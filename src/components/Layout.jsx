import React from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/contacts': 'Contacts',
  '/groups': 'Groups',
  '/templates': 'Templates',
  '/campaigns': 'Campaigns',
  '/clients': 'Clients',
};

const Layout = ({ children, userInfo }) => {
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] || 'SMS Platform';

  return (
    <div className="app-layout">
      <Sidebar userInfo={userInfo} />
      <main className="main-content">
        <header className="top-bar">
          <span className="top-bar-title">{pageTitle}</span>
        </header>
        {children}
      </main>
    </div>
  );
};

export default Layout;
