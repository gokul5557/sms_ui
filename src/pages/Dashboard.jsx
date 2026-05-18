import React, { useState, useEffect } from 'react';
import { Users, FolderOpen, LayoutTemplate, Briefcase, DollarSign, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

const StatCard = ({ title, value, icon: Icon, color }) => (
  <div className="glass-card animate-in" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
    <div style={{ padding: '1rem', background: `rgba(${color}, 0.1)`, borderRadius: '1rem' }}>
      <Icon size={28} color={`rgb(${color})`} />
    </div>
    <div>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>{title}</p>
      <h3 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{value}</h3>
    </div>
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/method/sms.sms.dashboard.api.get_dashboard_stats')
      .then(res => res.json())
      .then(data => {
        if (data.message) {
          setStats(data.message);
        } else if (data.exc) {
           toast.error("Failed to load dashboard data");
        }
      })
      .catch(err => {
        console.error(err);
        toast.error("Network error");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' }}>Loading Dashboard...</div>;
  }

  const isSuperAdmin = stats && stats.total_clients !== undefined;

  return (
    <div className="page-container animate-in">
      <header className="page-header">
        <h1 className="page-title">{isSuperAdmin ? 'Admin Overview' : 'Dashboard Overview'}</h1>
        <p className="page-description">Here is your current platform activity and metrics.</p>
      </header>
      
      {stats ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
          {isSuperAdmin ? (
            <>
              <StatCard title="Total Clients" value={stats.total_clients || 0} icon={Briefcase} color="79, 70, 229" />
              <StatCard title="Prepaid Clients" value={stats.total_prepaid || 0} icon={DollarSign} color="16, 185, 129" />
              <StatCard title="Postpaid Clients" value={stats.total_postpaid || 0} icon={MessageSquare} color="245, 158, 11" />
              <StatCard title="Total Wallet Balance" value={`$${stats.total_wallet_balance || 0}`} icon={DollarSign} color="59, 130, 246" />
            </>
          ) : (
            <>
              <StatCard title="Total Contacts" value={stats.total_contacts || 0} icon={Users} color="79, 70, 229" />
              <StatCard title="Total Groups" value={stats.total_groups || 0} icon={FolderOpen} color="16, 185, 129" />
              <StatCard title="Total Templates" value={stats.total_templates || 0} icon={LayoutTemplate} color="245, 158, 11" />
              <StatCard title="Wallet Balance" value={`$${stats.wallet_balance || 0}`} icon={DollarSign} color="59, 130, 246" />
            </>
          )}
        </div>
      ) : (
        <div className="blank-slate">
           <h3>No Data Available</h3>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
