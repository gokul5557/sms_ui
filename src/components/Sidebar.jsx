import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserSquare, FolderOpen,
  LayoutTemplate, LogOut, MessageSquare, Megaphone,
} from 'lucide-react';

const Sidebar = ({ userInfo }) => {
  const isSuperAdmin = userInfo?.is_super_admin;
  const displayName = userInfo?.full_name || userInfo?.name || 'User';
  const initials = displayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  const handleLogout = async () => {
    try {
      await fetch('/api/method/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <MessageSquare size={18} />
        </div>
        <div>
          <div className="sidebar-brand">SMS Platform</div>
          <div className="sidebar-brand-sub">Business Messaging</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Main</div>
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </NavLink>

        {isSuperAdmin ? (
          <>
            <div className="sidebar-section-label">Administration</div>
            <NavLink to="/clients" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <UserSquare size={18} />
              <span>Clients</span>
            </NavLink>
          </>
        ) : (
          <>
            <div className="sidebar-section-label">Messaging</div>
            <NavLink to="/contacts" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <Users size={18} />
              <span>Contacts</span>
            </NavLink>
            <NavLink to="/groups" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <FolderOpen size={18} />
              <span>Groups</span>
            </NavLink>
            <NavLink to="/templates" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <LayoutTemplate size={18} />
              <span>Templates</span>
            </NavLink>
            <NavLink to="/campaigns" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <Megaphone size={18} />
              <span>Campaigns</span>
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div className="user-name">{displayName}</div>
            <div className="user-role">{isSuperAdmin ? 'Administrator' : 'Client Account'}</div>
          </div>
        </div>
        <button className="nav-item" onClick={handleLogout} type="button">
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
