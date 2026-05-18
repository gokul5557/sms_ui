import React, { useState, useEffect } from 'react';
import { 
  Search, ChevronLeft, ChevronRight, Briefcase, Mail, Phone, 
  CheckCircle2, XCircle, LayoutGrid, List, Users, Landmark, Clock, UserCheck
} from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

const Clients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Layout state: 'list' or 'tile'
  const [layoutMode, setLayoutMode] = useState('list');

  // Pagination State
  const [page, setPage] = useState(1);
  const pageSize = 8; // Restrict output size to keep viewport free of page scrolling

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/method/sms.sms.clients.api.get_clients');
      const data = await res.json();
      if (res.ok && data.message) {
        // Sort alphabetically by name A-Z
        const sorted = (data.message || []).sort((a, b) => 
          a.client_name.localeCompare(b.client_name)
        );
        setClients(sorted);
      }
    } catch (err) {
      toast.error('Failed to load clients list');
    } finally {
      setLoading(false);
    }
  };

  // Reset pagination on search filter updates
  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  // Filter clients client-side
  const filteredClients = clients.filter(c => {
    const query = searchQuery.toLowerCase();
    return (
      c.client_name.toLowerCase().includes(query) ||
      (c.organization && c.organization.toLowerCase().includes(query)) ||
      c.email.toLowerCase().includes(query) ||
      (c.phone_number && c.phone_number.includes(query))
    );
  });

  // Pagination boundaries
  const totalPages = Math.ceil(filteredClients.length / pageSize) || 1;
  const paginatedClients = filteredClients.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  // Client-side analytics helpers
  const totalActive = clients.filter(c => c.status === 'Active').length;
  const totalPrepaid = clients.filter(c => c.plan_type === 'Prepaid').length;
  const totalPostpaid = clients.filter(c => c.plan_type === 'Postpaid').length;

  return (
    <div className="page-container animate-in">
      {/* Page Header */}
      <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Client Directory</h1>
          <p className="page-description">Browse registered clients, check plan privileges, and review account balances.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          
          {/* Segmented Layout Mode Switcher */}
          <div style={{ 
            display: 'flex', 
            background: 'rgba(255,255,255,0.05)', 
            border: '1px solid var(--border)', 
            borderRadius: '0.75rem', 
            padding: '0.25rem',
            gap: '0.25rem'
          }}>
            <button 
              onClick={() => setLayoutMode('tile')}
              title="Tile View"
              style={{ 
                background: layoutMode === 'tile' ? 'var(--primary)' : 'transparent',
                color: layoutMode === 'tile' ? 'white' : 'var(--text-muted)',
                border: 'none',
                padding: '0.375rem 0.625rem',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                transition: 'all 0.2s',
                outline: 'none'
              }}
            >
              <LayoutGrid size={16} />
            </button>
            <button 
              onClick={() => setLayoutMode('list')}
              title="List View"
              style={{ 
                background: layoutMode === 'list' ? 'var(--primary)' : 'transparent',
                color: layoutMode === 'list' ? 'white' : 'var(--text-muted)',
                border: 'none',
                padding: '0.375rem 0.625rem',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                transition: 'all 0.2s',
                outline: 'none'
              }}
            >
              <List size={16} />
            </button>
          </div>

          {/* Search bar */}
          <div style={{ position: 'relative', width: '220px' }}>
            <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search clients..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ 
                width: '100%', 
                padding: '0.5rem 1rem 0.5rem 2.25rem', 
                background: 'rgba(0,0,0,0.2)', 
                border: '1px solid var(--border)', 
                borderRadius: '0.75rem', 
                color: 'white',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            />
          </div>
        </div>
      </header>

      {/* Analytics Summary Panels */}
      {!loading && clients.length > 0 && (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
          gap: '1.25rem', 
          marginBottom: '2rem' 
        }}>
          <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.75rem', background: 'rgba(79, 70, 229, 0.1)', borderRadius: '0.75rem', color: 'var(--primary)' }}>
              <Users size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>Total Clients</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.125rem' }}>{clients.length}</div>
            </div>
          </div>

          <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.75rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '0.75rem', color: '#10b981' }}>
              <UserCheck size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>Active Tiers</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.125rem' }}>{totalActive}</div>
            </div>
          </div>

          <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
            <div style={{ padding: '0.75rem', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '0.75rem', color: '#f59e0b' }}>
              <Landmark size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>Prepaid vs Postpaid</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.125rem' }}>
                {totalPrepaid} / {totalPostpaid}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Retrieving client catalogs...</div>
      ) : filteredClients.length === 0 ? (
        <div className="blank-slate">
          <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '50%', marginBottom: '1rem' }}>
            <Users size={32} color="var(--primary)" />
          </div>
          <h3>{searchQuery ? 'No Match Found' : 'No Clients Available'}</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {searchQuery ? 'Try matching by client name, email or organization.' : 'Clients will appear here once registered on the network.'}
          </p>
        </div>
      ) : (
        <>
          {/* TILE VIEW LAYOUT */}
          {layoutMode === 'tile' && (
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', 
              gap: '1.25rem', 
              marginBottom: '1.5rem' 
            }}>
              {paginatedClients.map((client) => {
                const initials = client.client_name ? client.client_name.substring(0, 2).toUpperCase() : 'CL';
                return (
                  <motion.div 
                    layout
                    key={client.name}
                    className="glass-card"
                    style={{ 
                      padding: '1.5rem', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      height: '210px', 
                      justifyContent: 'space-between',
                      border: '1px solid rgba(255,255,255,0.05)',
                      background: 'rgba(24, 24, 27, 0.6)'
                    }}
                    whileHover={{ transform: 'translateY(-2px)', borderColor: 'var(--primary)' }}
                  >
                    {/* Header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        background: 'var(--primary-light)',
                        color: 'var(--primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.875rem'
                      }}>
                        {initials}
                      </div>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <h4 style={{ fontWeight: 700, fontSize: '0.95rem', margin: 0 }} title={client.client_name}>{client.client_name}</h4>
                        <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
                          {client.organization || 'No Organization'}
                        </span>
                      </div>
                    </div>

                    {/* Contact Rows */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', margin: '0.75rem 0' }}>
                      <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <Mail size={12} color="var(--text-muted)" /> {client.email}
                      </div>
                      {client.phone_number && (
                        <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                          <Phone size={12} color="var(--text-muted)" /> {client.phone_number}
                        </div>
                      )}
                    </div>

                    {/* Metadata Badges Footer */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                      <span style={{
                        background: client.status === 'Active' ? 'var(--primary-light)' : 'rgba(255,255,255,0.05)',
                        color: client.status === 'Active' ? 'var(--primary)' : 'var(--text-muted)',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '50px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        {client.status === 'Active' && <CheckCircle2 size={11} />}
                        {client.status === 'Active' ? 'Active' : 'Suspended'}
                      </span>

                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: client.plan_type === 'Postpaid' ? '#3b82f6' : '#10b981' }}>
                          {client.plan_type}
                        </span>
                        <span style={{ 
                          background: 'rgba(255,255,255,0.03)', 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '0.375rem', 
                          fontSize: '0.775rem', 
                          fontFamily: 'monospace', 
                          fontWeight: 700 
                        }}>
                          ₹{parseFloat(client.balance || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* LIST VIEW LAYOUT */}
          {layoutMode === 'list' && (
            <div className="glass-card" style={{ overflow: 'hidden', marginBottom: '1.5rem' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(0,0,0,0.2)' }}>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Client Profile</th>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Contact Address</th>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Plan Tier</th>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Wallet Balance</th>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedClients.map((client) => {
                      const initials = client.client_name ? client.client_name.substring(0, 2).toUpperCase() : 'CL';
                      return (
                        <tr key={client.name} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          {/* Name & Org */}
                          <td style={{ padding: '1.25rem 1.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                background: 'var(--primary-light)',
                                color: 'var(--primary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 700,
                                fontSize: '0.875rem'
                              }}>
                                {initials}
                              </div>
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{client.client_name}</div>
                                {client.organization && (
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.125rem' }}>
                                    <Briefcase size={12} /> {client.organization}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Email & Phone */}
                          <td style={{ padding: '1.25rem 1.5rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                <Mail size={13} color="var(--text-muted)" /> {client.email}
                              </span>
                              {client.phone_number && (
                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                  <Phone size={13} color="var(--text-muted)" /> {client.phone_number}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Plan Type */}
                          <td style={{ padding: '1.25rem 1.5rem' }}>
                            <span style={{
                              background: client.plan_type === 'Postpaid' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                              color: client.plan_type === 'Postpaid' ? '#3b82f6' : '#10b981',
                              padding: '0.25rem 0.625rem',
                              borderRadius: '50px',
                              fontSize: '0.75rem',
                              fontWeight: 700
                            }}>
                              {client.plan_type}
                            </span>
                          </td>

                          {/* Balance */}
                          <td style={{ padding: '1.25rem 1.5rem' }}>
                            <div style={{ 
                              background: 'rgba(255,255,255,0.03)', 
                              border: '1px solid rgba(255,255,255,0.05)', 
                              padding: '0.375rem 0.75rem', 
                              borderRadius: '0.5rem', 
                              display: 'inline-block',
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: '0.9rem',
                              color: 'white'
                            }}>
                              ₹{parseFloat(client.balance || '0').toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                          </td>

                          {/* Status */}
                          <td style={{ padding: '1.25rem 1.5rem' }}>
                            <span style={{ 
                              background: client.status === 'Active' ? 'var(--primary-light)' : 'rgba(255,255,255,0.05)',
                              color: client.status === 'Active' ? 'var(--primary)' : 'var(--text-muted)',
                              padding: '0.25rem 0.625rem',
                              borderRadius: '50px',
                              fontSize: '0.725rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}>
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

          {/* Premium Pagination Footer */}
          {totalPages > 1 && (
            <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderRadius: '1rem' }}>
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))} 
                disabled={page === 1}
                className="btn" 
                style={{ 
                  background: page === 1 ? 'transparent' : 'var(--primary-light)', 
                  color: page === 1 ? 'var(--text-muted)' : 'var(--primary)',
                  opacity: page === 1 ? 0.5 : 1,
                  padding: '0.5rem 1rem'
                }}
              >
                <ChevronLeft size={18} /> Previous
              </button>
              
              <span style={{ color: 'var(--text-main)', fontSize: '0.875rem', fontWeight: 600 }}>
                Page <span style={{ color: 'var(--primary)' }}>{page}</span> of {totalPages}
              </span>
              
              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
                disabled={page === totalPages}
                className="btn" 
                style={{ 
                  background: page === totalPages ? 'transparent' : 'var(--primary-light)', 
                  color: page === totalPages ? 'var(--text-muted)' : 'var(--primary)',
                  opacity: page === totalPages ? 0.5 : 1,
                  padding: '0.5rem 1rem'
                }}
              >
                Next <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Clients;
