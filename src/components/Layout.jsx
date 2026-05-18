import React from 'react';
import Sidebar from './Sidebar';

const Layout = ({ children, userInfo }) => {
  return (
    <div className="app-layout">
      <Sidebar userInfo={userInfo} />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;
