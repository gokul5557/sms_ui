import React, { useState, useEffect } from 'react';
import { Users, FolderOpen, LayoutTemplate, Briefcase, DollarSign, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/ui/PageHeader';
import LoadingState from '../components/ui/LoadingState';
import EmptyState from '../components/ui/EmptyState';

const STAT_COLORS = {
  indigo: { bg: 'var(--primary-light)', color: 'var(--primary)' },
  green: { bg: 'var(--success-bg)', color: 'var(--success)' },
  amber: { bg: 'var(--warning-bg)', color: 'var(--warning)' },
  blue: { bg: 'var(--info-bg)', color: 'var(--info)' },
};

const StatCard = ({ title, value, icon: Icon, variant = 'indigo' }) => {
  const colors = STAT_COLORS[variant] || STAT_COLORS.indigo;
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: colors.bg, color: colors.color }}>
        <Icon size={22} />
      </div>
      <div>
        <p className="stat-label">{title}</p>
        <h3 className="stat-value">{value}</h3>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/method/sms.sms.dashboard.api.get_dashboard_stats')
      .then(res => res.json())
      .then(data => {
        if (data.message) setStats(data.message);
        else if (data.exc) toast.error('Failed to load dashboard data');
      })
      .catch(() => toast.error('Network error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <LoadingState message="Loading dashboard..." />
      </div>
    );
  }

  const isSuperAdmin = stats && stats.total_clients !== undefined;

  return (
    <div className="page-container">
      <PageHeader
        title={isSuperAdmin ? 'Admin Overview' : 'Dashboard'}
        description="Monitor your platform activity, balances, and key metrics at a glance."
      />

      {stats ? (
        <div className="stats-grid">
          {isSuperAdmin ? (
            <>
              <StatCard title="Total Clients" value={stats.total_clients || 0} icon={Briefcase} variant="indigo" />
              <StatCard title="Prepaid Clients" value={stats.total_prepaid || 0} icon={DollarSign} variant="green" />
              <StatCard title="Postpaid Clients" value={stats.total_postpaid || 0} icon={MessageSquare} variant="amber" />
              <StatCard title="Total Wallet Balance" value={`$${stats.total_wallet_balance || 0}`} icon={DollarSign} variant="blue" />
            </>
          ) : (
            <>
              <StatCard title="Total Contacts" value={stats.total_contacts || 0} icon={Users} variant="indigo" />
              <StatCard title="Total Groups" value={stats.total_groups || 0} icon={FolderOpen} variant="green" />
              <StatCard title="Total Templates" value={stats.total_templates || 0} icon={LayoutTemplate} variant="amber" />
              <StatCard title="Wallet Balance" value={`$${stats.wallet_balance || 0}`} icon={DollarSign} variant="blue" />
            </>
          )}
        </div>
      ) : (
        <EmptyState title="No data available" description="Dashboard statistics could not be loaded." />
      )}
    </div>
  );
};

export default Dashboard;
