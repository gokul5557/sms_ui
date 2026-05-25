import React, { useState, useEffect } from 'react';
import {
  Briefcase, Mail, Phone, CheckCircle2, LayoutGrid, List, Users, Landmark, UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/ui/PageHeader';
import LoadingState from '../components/ui/LoadingState';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import SearchInput from '../components/ui/SearchInput';

const STAT_COLORS = {
  indigo: { bg: 'var(--primary-light)', color: 'var(--primary)' },
  green: { bg: 'var(--success-bg)', color: 'var(--success)' },
  amber: { bg: 'var(--warning-bg)', color: 'var(--warning)' },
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

const Clients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState('list');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/method/sms.sms.clients.api.get_clients');
      const data = await res.json();
      if (res.ok && data.message) {
        const sorted = (data.message || []).sort((a, b) =>
          a.client_name.localeCompare(b.client_name)
        );
        setClients(sorted);
      }
    } catch {
      toast.error('Failed to load clients list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  const filteredClients = clients.filter(c => {
    const query = searchQuery.toLowerCase();
    return (
      c.client_name.toLowerCase().includes(query) ||
      (c.organization && c.organization.toLowerCase().includes(query)) ||
      c.email.toLowerCase().includes(query) ||
      (c.phone_number && c.phone_number.includes(query))
    );
  });

  const totalPages = Math.ceil(filteredClients.length / pageSize) || 1;
  const paginatedClients = filteredClients.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const totalActive = clients.filter(c => c.status === 'Active').length;
  const totalPrepaid = clients.filter(c => c.plan_type === 'Prepaid').length;
  const totalPostpaid = clients.filter(c => c.plan_type === 'Postpaid').length;

  return (
    <div className="page-container">
      <PageHeader
        title="Client Directory"
        description="Browse registered clients, check plan privileges, and review account balances."
        actions={
          <>
            <div className="segmented-control">
              <button
                type="button"
                onClick={() => setLayoutMode('tile')}
                title="Tile View"
                className={`segmented-btn${layoutMode === 'tile' ? ' active' : ''}`}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('list')}
                title="List View"
                className={`segmented-btn${layoutMode === 'list' ? ' active' : ''}`}
              >
                <List size={16} />
              </button>
            </div>
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clients..."
              style={{ width: '220px' }}
            />
          </>
        }
      />

      {!loading && clients.length > 0 && (
        <div className="stats-grid mb-lg">
          <StatCard title="Total Clients" value={clients.length} icon={Users} variant="indigo" />
          <StatCard title="Active Tiers" value={totalActive} icon={UserCheck} variant="green" />
          <StatCard
            title="Prepaid vs Postpaid"
            value={`${totalPrepaid} / ${totalPostpaid}`}
            icon={Landmark}
            variant="amber"
          />
        </div>
      )}

      {loading ? (
        <LoadingState message="Retrieving client catalogs..." />
      ) : filteredClients.length === 0 ? (
        <EmptyState
          icon={Users}
          title={searchQuery ? 'No Match Found' : 'No Clients Available'}
          description={
            searchQuery
              ? 'Try matching by client name, email or organization.'
              : 'Clients will appear here once registered on the network.'
          }
        />
      ) : (
        <>
          {layoutMode === 'tile' && (
            <div className="tile-grid">
              {paginatedClients.map((client) => {
                const initials = client.client_name ? client.client_name.substring(0, 2).toUpperCase() : 'CL';
                return (
                  <div key={client.name} className="tile-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div className="user-avatar">{initials}</div>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <h4 style={{ fontWeight: 700, fontSize: '0.9375rem', margin: 0 }} title={client.client_name}>
                          {client.client_name}
                        </h4>
                        <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {client.organization || 'No Organization'}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', margin: '0.75rem 0' }}>
                      <div className="text-muted" style={{ fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <Mail size={12} /> {client.email}
                      </div>
                      {client.phone_number && (
                        <div className="text-muted" style={{ fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                          <Phone size={12} /> {client.phone_number}
                        </div>
                      )}
                    </div>

                    <div
                      className="flex-between"
                      style={{ marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}
                    >
                      <span className={`badge ${client.status === 'Active' ? 'badge-primary' : 'badge-neutral'}`}>
                        {client.status === 'Active' && <CheckCircle2 size={11} />}
                        {client.status === 'Active' ? 'Active' : 'Suspended'}
                      </span>
                      <div className="flex-between gap-sm">
                        <span className={`badge ${client.plan_type === 'Postpaid' ? 'badge-info' : 'badge-success'}`}>
                          {client.plan_type}
                        </span>
                        <span className="text-mono" style={{ fontWeight: 700 }}>
                          ₹{parseFloat(client.balance || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {layoutMode === 'list' && (
            <div className="card table-card">
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Client Profile</th>
                      <th>Contact Address</th>
                      <th>Plan Tier</th>
                      <th>Wallet Balance</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedClients.map((client) => {
                      const initials = client.client_name ? client.client_name.substring(0, 2).toUpperCase() : 'CL';
                      return (
                        <tr key={client.name}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div className="user-avatar">{initials}</div>
                              <div>
                                <strong>{client.client_name}</strong>
                                {client.organization && (
                                  <div className="text-muted" style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.125rem' }}>
                                    <Briefcase size={12} /> {client.organization}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <span style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                <Mail size={13} className="text-muted" /> {client.email}
                              </span>
                              {client.phone_number && (
                                <span className="text-muted" style={{ fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                  <Phone size={13} /> {client.phone_number}
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${client.plan_type === 'Postpaid' ? 'badge-info' : 'badge-success'}`}>
                              {client.plan_type}
                            </span>
                          </td>
                          <td>
                            <span className="text-mono" style={{ fontWeight: 700 }}>
                              ₹{parseFloat(client.balance || '0').toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${client.status === 'Active' ? 'badge-primary' : 'badge-neutral'}`}>
                              {client.status === 'Active' && <CheckCircle2 size={12} />}
                              {client.status === 'Active' ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default Clients;
