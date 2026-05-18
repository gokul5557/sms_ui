import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, UserSquare, FolderOpen, LayoutTemplate, LogOut, Sparkles } from 'lucide-react';

const Sidebar = ({ userInfo }) => {
  const isSuperAdmin = userInfo?.is_super_admin;

  const handleLogout = async () => {
    try {
      await fetch('/api/method/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="sidebar animate-in">
      <div className="sidebar-header">
        <div style={{ padding: '0.5rem', background: 'var(--primary-light)', borderRadius: '0.5rem' }}>
          <Sparkles size={24} color="var(--primary)" />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.025em' }}>SMS Pro</h2>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </NavLink>

        {isSuperAdmin ? (
          <NavLink to="/clients" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <UserSquare size={20} />
            <span>Clients</span>
          </NavLink>
        ) : (
          <>
            <NavLink to="/contacts" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <Users size={20} />
              <span>Contacts</span>
            </NavLink>
            <NavLink to="/groups" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <FolderOpen size={20} />
              <span>Groups</span>
            </NavLink>
            <NavLink to="/templates" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <LayoutTemplate size={20} />
              <span>Templates</span>
            </NavLink>
          </>
        )}
      </nav>

      <div style={{ marginTop: 'auto', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
        <button className="nav-item" onClick={handleLogout} style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer' }}>
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
