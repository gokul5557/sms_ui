import React, { useState, useEffect } from 'react';
import {
  Plus, Edit2, Trash2, X, ChevronLeft,
  Megaphone, Send, Calendar, Clock,
  UserCheck, LayoutGrid, List, Play, Eye, XCircle,
  FolderOpen
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getFrappeError } from '../utils/error';
import PageHeader from '../components/ui/PageHeader';
import LoadingState from '../components/ui/LoadingState';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import SearchInput from '../components/ui/SearchInput';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';

const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'Draft': return 'badge badge-neutral';
    case 'Scheduled': return 'badge badge-info';
    case 'Processing': return 'badge badge-warning';
    case 'Sent': return 'badge badge-success';
    case 'Failed': return 'badge badge-danger';
    default: return 'badge badge-neutral';
  }
};

const Campaigns = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [groups, setGroups] = useState([]);

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [viewState, setViewState] = useState('directory');
  const [layout, setLayout] = useState('tile');

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isDetailsDrawerOpen, setIsDetailsDrawerOpen] = useState(false);

  const [editingCampaign, setEditingCampaign] = useState(null);
  const [selectedCampaignForSchedule, setSelectedCampaignForSchedule] = useState(null);
  const [viewingCampaignDetails, setViewingCampaignDetails] = useState(null);

  const [formData, setFormData] = useState({
    campaign_name: '',
    template: '',
    selectedContacts: [],
    selectedGroups: [],
    exemptedContacts: []
  });

  const [groupSearch, setGroupSearch] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [exemptSearch, setExemptSearch] = useState('');

  const [scheduleTime, setScheduleTime] = useState('');

  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchCampaigns(false),
        fetchTemplates(),
        fetchContacts(),
        fetchGroups()
      ]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCampaigns = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const res = await fetch('/api/method/sms.sms.campaigns_api.get_campaigns');
      const data = await res.json();
      if (res.ok && data.message) {
        const sorted = (data.message || []).sort((a, b) =>
          b.name.localeCompare(a.name)
        );
        setCampaigns(sorted);
      }
    } catch (err) {
      toast.error('Failed to load campaigns');
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await fetch('/api/method/sms.sms.templates_api.get_templates');
      const data = await res.json();
      if (res.ok && data.message) {
        const activeTemplates = (data.message || []).filter(t => t.status === 'Active');
        setTemplates(activeTemplates);
      }
    } catch (err) {
      console.error('Templates fetch error:', err);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await fetch('/api/method/sms.sms.contact.api.get_contacts?page_size=1000');
      const data = await res.json();
      if (res.ok && data.message && data.message.contacts) {
        setContacts(data.message.contacts);
      }
    } catch (err) {
      console.error('Contacts fetch error:', err);
    }
  };

  const fetchGroups = async () => {
    try {
      const res = await fetch('/api/method/sms.sms.group.api.get_groups?page_size=1000');
      const data = await res.json();
      if (res.ok && data.message && data.message.groups) {
        setGroups(data.message.groups);
      }
    } catch (err) {
      console.error('Groups fetch error:', err);
    }
  };

  const fetchCampaignDetails = async (campaignId) => {
    try {
      const res = await fetch(`/api/method/sms.sms.campaigns_api.get_campaign?campaign_id=${campaignId}`);
      const data = await res.json();
      if (res.ok && data.message) {
        setViewingCampaignDetails(data.message);
      }
    } catch (err) {
      toast.error('Failed to load campaign logs');
    }
  };

  const showConfirm = (title, message, onConfirmCallback) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirmCallback();
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  const handleOpenBuilder = (campaign = null) => {
    setGroupSearch('');
    setContactSearch('');
    setExemptSearch('');

    if (campaign) {
      const fetchFullCampaign = async () => {
        const tId = toast.loading('Loading full campaign data...');
        try {
          const res = await fetch(`/api/method/sms.sms.campaigns_api.get_campaign?campaign_id=${campaign.campaign_id}`);
          const data = await res.json();
          if (res.ok && data.message) {
            const fullDoc = data.message;
            setEditingCampaign(fullDoc);

            const contactNames = (fullDoc.contact_list || '').split(',').filter(Boolean);
            const groupNames = (fullDoc.group_list || '').split(',').filter(Boolean);
            const exemptNames = (fullDoc.exempted_users_from_group_list || '').split(',').filter(Boolean);

            const mappedContacts = contacts
              .filter(c => contactNames.includes(c.contact_person_name))
              .map(c => c.name);

            const mappedGroups = groups
              .filter(g => groupNames.includes(g.group_name))
              .map(g => g.name);

            const mappedExempt = contacts
              .filter(c => exemptNames.includes(c.contact_person_name))
              .map(c => c.name);

            setFormData({
              campaign_name: fullDoc.campaign_name || '',
              template: fullDoc.template || '',
              selectedContacts: mappedContacts,
              selectedGroups: mappedGroups,
              exemptedContacts: mappedExempt
            });
            setViewState('builder');
          } else {
            toast.error(getFrappeError(data, 'Failed to fetch campaign details'));
          }
        } catch (err) {
          toast.error('Network error');
        } finally {
          toast.dismiss(tId);
        }
      };

      fetchFullCampaign();
    } else {
      setEditingCampaign(null);
      setFormData({
        campaign_name: '',
        template: '',
        selectedContacts: [],
        selectedGroups: [],
        exemptedContacts: []
      });
      setViewState('builder');
    }
  };

  const handleCloseBuilder = () => {
    setViewState('directory');
    setEditingCampaign(null);
  };

  const handleSaveCampaignSubmit = async () => {
    if (!formData.campaign_name.trim()) {
      toast.error('Campaign Name is required');
      return;
    }
    if (!formData.template) {
      toast.error('Please select a template');
      return;
    }
    if (formData.selectedContacts.length === 0 && formData.selectedGroups.length === 0) {
      toast.error('Please select at least one contact or group to target!');
      return;
    }

    const isEditing = !!editingCampaign;
    const url = isEditing
      ? '/api/method/sms.sms.campaigns_api.update_campaign'
      : '/api/method/sms.sms.campaigns_api.create_campaign';

    const payload = {
      campaign_name: formData.campaign_name,
      template: formData.template,
      contact_list: formData.selectedContacts.join(','),
      group_list: formData.selectedGroups.join(','),
      exempted_users_from_group_list: formData.exemptedContacts.join(',')
    };

    if (isEditing) {
      payload.campaign_id = editingCampaign.campaign_id;
    }

    const tId = toast.loading(isEditing ? 'Updating campaign details...' : 'Creating your campaign...');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        toast.success(isEditing ? 'Campaign modifications saved!' : 'Campaign created successfully!', { id: tId });
        fetchCampaigns(false);
        handleCloseBuilder();
      } else {
        toast.error(getFrappeError(data, 'Action failed'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    }
  };

  const handleDelete = (campaign) => {
    showConfirm(
      'Delete Campaign',
      `Are you sure you want to permanently delete the campaign "${campaign.campaign_name}"? This action cannot be undone.`,
      async () => {
        const tId = toast.loading('Deleting campaign...');
        try {
          const res = await fetch('/api/method/sms.sms.campaigns_api.delete_campaign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ campaign_id: campaign.campaign_id })
          });
          if (res.ok) {
            toast.success('Campaign deleted', { id: tId });
            fetchCampaigns(false);
          } else {
            const data = await res.json().catch(() => ({}));
            toast.error(getFrappeError(data, 'Failed to delete'), { id: tId });
          }
        } catch (err) {
          toast.error('Network error', { id: tId });
        }
      }
    );
  };

  const handleSendCampaign = async (campaign) => {
    const tId = toast.loading('Queuing campaign SMS broadcast...');
    try {
      const res = await fetch('/api/method/sms.sms.campaigns_api.send_campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaign_id: campaign.campaign_id })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Campaign execution started successfully!', { id: tId });
        fetchCampaigns(false);
      } else {
        toast.error(getFrappeError(data, 'Execution failed'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    }
  };

  const handleOpenScheduleModal = (campaign) => {
    setSelectedCampaignForSchedule(campaign);
    const now = new Date();
    now.setMinutes(now.getMinutes() + 10);

    const offset = now.getTimezoneOffset();
    const localNow = new Date(now.getTime() - (offset * 60 * 1000));
    setScheduleTime(localNow.toISOString().slice(0, 16));

    setIsScheduleModalOpen(true);
  };

  const handleScheduleCampaignSubmit = async (e) => {
    e.preventDefault();
    if (!scheduleTime) {
      toast.error('Please choose a valid scheduling time');
      return;
    }

    const formattedTime = scheduleTime.replace('T', ' ') + ':00';

    const tId = toast.loading('Scheduling campaign...');
    try {
      const res = await fetch('/api/method/sms.sms.campaigns_api.schedule_campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaign_id: selectedCampaignForSchedule.campaign_id,
          schedule_time: formattedTime
        })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Campaign successfully scheduled!', { id: tId });
        setIsScheduleModalOpen(false);
        fetchCampaigns(false);
      } else {
        toast.error(getFrappeError(data, 'Scheduling failed'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    }
  };

  const handleViewLogs = async (campaign) => {
    setViewingCampaignDetails(null);
    setIsDetailsDrawerOpen(true);
    fetchCampaignDetails(campaign.campaign_id);
  };

  const toggleContact = (contactDocName) => {
    setFormData(prev => {
      const selected = prev.selectedContacts.includes(contactDocName)
        ? prev.selectedContacts.filter(c => c !== contactDocName)
        : [...prev.selectedContacts, contactDocName];
      return { ...prev, selectedContacts: selected };
    });
  };

  const toggleGroup = (groupDocName) => {
    setFormData(prev => {
      const selected = prev.selectedGroups.includes(groupDocName)
        ? prev.selectedGroups.filter(g => g !== groupDocName)
        : [...prev.selectedGroups, groupDocName];
      return { ...prev, selectedGroups: selected };
    });
  };

  const toggleExemptContact = (contactDocName) => {
    setFormData(prev => {
      const selected = prev.exemptedContacts.includes(contactDocName)
        ? prev.exemptedContacts.filter(c => c !== contactDocName)
        : [...prev.exemptedContacts, contactDocName];
      return { ...prev, exemptedContacts: selected };
    });
  };

  const filteredCampaigns = campaigns.filter(c => {
    const query = searchQuery.toLowerCase();
    return (
      c.campaign_name.toLowerCase().includes(query) ||
      c.campaign_id.toLowerCase().includes(query) ||
      c.template.toLowerCase().includes(query) ||
      c.status.toLowerCase().includes(query)
    );
  });

  const totalPages = Math.ceil(filteredCampaigns.length / pageSize) || 1;

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [filteredCampaigns.length, totalPages, page]);

  const paginatedCampaigns = filteredCampaigns.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const filteredGroupsForBuilder = groups.filter(g => {
    const query = groupSearch.toLowerCase();
    return g.group_name.toLowerCase().includes(query) || g.group_id.toLowerCase().includes(query);
  });

  const filteredContactsForBuilder = contacts.filter(c => {
    const query = contactSearch.toLowerCase();
    return (
      c.contact_person_name.toLowerCase().includes(query) ||
      c.phone_number.includes(query) ||
      (c.contact_email || '').toLowerCase().includes(query)
    );
  });

  const filteredExemptsForBuilder = contacts.filter(c => {
    const query = exemptSearch.toLowerCase();
    return (
      c.contact_person_name.toLowerCase().includes(query) ||
      c.phone_number.includes(query)
    );
  });

  const renderCampaignActions = (campaign, compact = false) => {
    const isExecutable = ['Draft', 'Failed'].includes(campaign.status);
    const btnClass = compact ? 'btn btn-sm' : 'btn btn-sm';

    return (
      <>
        {isExecutable ? (
          <>
            <button
              onClick={() => handleSendCampaign(campaign)}
              className={`${btnClass} btn-primary`}
              title="Send Immediately"
              type="button"
            >
              <Play size={compact ? 10 : 12} fill="white" /> Run
            </button>
            <button
              onClick={() => handleOpenScheduleModal(campaign)}
              className={`${btnClass} btn-secondary`}
              title="Schedule future dispatch"
              type="button"
            >
              <Calendar size={compact ? 10 : 12} /> Schedule
            </button>
          </>
        ) : (
          <button
            onClick={() => handleViewLogs(campaign)}
            className={`${btnClass} btn-secondary`}
            type="button"
          >
            <Eye size={compact ? 10 : 12} /> {compact ? 'Logs' : 'View Logs'}
          </button>
        )}
        {campaign.status === 'Draft' && (
          <button
            onClick={() => handleOpenBuilder(campaign)}
            className="btn-icon primary"
            title="Edit Campaign details on builder board"
            type="button"
          >
            <Edit2 size={compact ? 14 : 15} />
          </button>
        )}
        <button
          onClick={() => handleDelete(campaign)}
          className="btn-icon danger"
          title="Delete Campaign"
          type="button"
        >
          <Trash2 size={compact ? 14 : 15} />
        </button>
      </>
    );
  };

  return (
    <div className="page-container">

      {viewState === 'directory' && (
        <>
          <PageHeader
            title="Campaigns"
            description="Create multi-recipient message broadcasts, schedule campaigns, and track real-time delivery logs."
            actions={
              <>
                <div className="segmented-control">
                  <button
                    onClick={() => setLayout('tile')}
                    title="Tile View"
                    className={`segmented-btn ${layout === 'tile' ? 'active' : ''}`}
                    type="button"
                  >
                    <LayoutGrid size={16} />
                  </button>
                  <button
                    onClick={() => setLayout('list')}
                    title="List View"
                    className={`segmented-btn ${layout === 'list' ? 'active' : ''}`}
                    type="button"
                  >
                    <List size={16} />
                  </button>
                </div>

                <SearchInput
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search campaigns..."
                  style={{ width: '200px' }}
                />

                <button className="btn btn-primary" onClick={() => handleOpenBuilder()} type="button">
                  <Plus size={18} /> New Campaign
                </button>
              </>
            }
          />

          {loading ? (
            <LoadingState message="Loading campaigns..." />
          ) : filteredCampaigns.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title={searchQuery ? 'No Match Found' : 'No Campaigns Found'}
              description={
                searchQuery
                  ? 'Try redefining your search keyword filter.'
                  : 'Launch marketing campaigns and blast text notifications in bulk.'
              }
              action={
                !searchQuery ? (
                  <button className="btn btn-primary" onClick={() => handleOpenBuilder()} type="button">
                    <Plus size={18} /> Create Your First Campaign
                  </button>
                ) : null
              }
            />
          ) : (
            <>
              {layout === 'tile' && (
                <div className="tile-grid">
                  {paginatedCampaigns.map((campaign) => {
                    const isExecutable = ['Draft', 'Failed'].includes(campaign.status);
                    return (
                      <div key={campaign.name} className="tile-card">
                        <div>
                          <div className="flex-between" style={{ marginBottom: '1rem' }}>
                            <div>
                              <h4 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>
                                {campaign.campaign_name}
                              </h4>
                              <span className="text-mono text-muted">{campaign.campaign_id}</span>
                            </div>
                            <span className={getStatusBadgeClass(campaign.status)}>{campaign.status}</span>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
                            <div className="flex-between" style={{ fontSize: '0.875rem' }}>
                              <span className="text-muted">Template:</span>
                              <span className="text-mono">{campaign.template}</span>
                            </div>
                            {campaign.schedule_time && (
                              <div className="flex-between" style={{ fontSize: '0.875rem' }}>
                                <span className="text-muted">Scheduled:</span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                  <Clock size={12} />
                                  {campaign.schedule_time}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div
                          className="flex-between gap-sm"
                          style={{ paddingTop: '0.875rem', borderTop: '1px solid var(--border)' }}
                        >
                          <div className="flex-between gap-sm">
                            {isExecutable ? (
                              <>
                                <button
                                  onClick={() => handleSendCampaign(campaign)}
                                  className="btn btn-sm btn-primary"
                                  title="Send Immediately"
                                  type="button"
                                >
                                  <Play size={12} fill="white" /> Run
                                </button>
                                <button
                                  onClick={() => handleOpenScheduleModal(campaign)}
                                  className="btn btn-sm btn-secondary"
                                  title="Schedule future dispatch"
                                  type="button"
                                >
                                  <Calendar size={12} /> Schedule
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => handleViewLogs(campaign)}
                                className="btn btn-sm btn-secondary"
                                type="button"
                              >
                                <Eye size={12} /> View Logs
                              </button>
                            )}
                          </div>
                          <div className="flex-between gap-sm">
                            {campaign.status === 'Draft' && (
                              <button
                                onClick={() => handleOpenBuilder(campaign)}
                                className="btn-icon primary"
                                title="Edit Campaign details on builder board"
                                type="button"
                              >
                                <Edit2 size={15} />
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(campaign)}
                              className="btn-icon danger"
                              title="Delete Campaign"
                              type="button"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {layout === 'list' && (
                <div className="card table-card">
                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Campaign Name</th>
                          <th>Campaign ID</th>
                          <th>Template</th>
                          <th>Scheduled Time</th>
                          <th>Status</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedCampaigns.map((campaign) => (
                          <tr key={campaign.name}>
                            <td><strong>{campaign.campaign_name}</strong></td>
                            <td className="text-mono text-muted">{campaign.campaign_id}</td>
                            <td className="text-mono">{campaign.template}</td>
                            <td className="text-muted">{campaign.schedule_time || 'Immediate'}</td>
                            <td>
                              <span className={getStatusBadgeClass(campaign.status)}>{campaign.status}</span>
                            </td>
                            <td className="text-right">
                              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                                {renderCampaignActions(campaign, true)}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </>
      )}

      {viewState === 'builder' && (
        <div>
          <div className="flex-between mb-lg">
            <div>
              <button className="back-link" onClick={handleCloseBuilder} type="button">
                <ChevronLeft size={16} /> Back to Directory
              </button>
              <h2 className="page-title">
                {editingCampaign ? 'Modify Campaign Settings' : 'Craft New Campaign Broadcast'}
              </h2>
            </div>

            <button className="btn btn-primary" onClick={handleSaveCampaignSubmit} type="button">
              <Send size={16} /> Save Campaign
            </button>
          </div>

          <div className="card card-padded mb-lg" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            <div className="input-group" style={{ margin: 0 }}>
              <label>Campaign Title *</label>
              <input
                type="text"
                placeholder="Product Launch Launchpad"
                required
                disabled={!!editingCampaign}
                value={formData.campaign_name}
                onChange={(e) => setFormData({ ...formData, campaign_name: e.target.value })}
              />
            </div>

            <div className="input-group" style={{ margin: 0 }}>
              <label>Active SMS Template *</label>
              <select
                required
                value={formData.template}
                onChange={(e) => setFormData({ ...formData, template: e.target.value })}
              >
                <option value="">Choose Template</option>
                {templates.map(tmpl => (
                  <option key={tmpl.name} value={tmpl.name}>
                    {tmpl.template_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1.5rem', alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', height: '360px' }}>
                <div className="flex-between" style={{ marginBottom: '1rem' }}>
                  <div className="flex-between gap-sm">
                    <FolderOpen size={20} color="var(--primary)" />
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Select Target Groups</h3>
                  </div>
                  <span className="text-muted" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                    {formData.selectedGroups.length} selected
                  </span>
                </div>

                <SearchInput
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  placeholder="Search groups..."
                  style={{ marginBottom: '1rem' }}
                />

                <div className="select-list">
                  {filteredGroupsForBuilder.length === 0 ? (
                    <div className="blank-slate" style={{ minHeight: 'auto', padding: '2rem' }}>
                      <p style={{ margin: 0 }}>No groups match search.</p>
                    </div>
                  ) : (
                    filteredGroupsForBuilder.map(grp => {
                      const isSelected = formData.selectedGroups.includes(grp.name);
                      return (
                        <div
                          key={grp.name}
                          onClick={() => toggleGroup(grp.name)}
                          className={`select-item ${isSelected ? 'selected' : ''}`}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && toggleGroup(grp.name)}
                        >
                          <div>
                            <span style={{ fontWeight: isSelected ? 600 : 500, fontSize: '0.875rem' }}>
                              {grp.group_name}
                            </span>
                            <span className="text-muted" style={{ fontSize: '0.75rem', display: 'block' }}>
                              ID: {grp.group_id}
                            </span>
                          </div>
                          <span className={isSelected ? 'badge badge-primary' : 'badge badge-neutral'}>
                            {grp.contact_count || 0} contacts
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', height: '420px' }}>
                <div className="flex-between" style={{ marginBottom: '1rem' }}>
                  <div className="flex-between gap-sm">
                    <UserCheck size={20} color="var(--primary)" />
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Select Direct Recipients</h3>
                  </div>
                  <span className="text-muted" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                    {formData.selectedContacts.length} selected
                  </span>
                </div>

                <SearchInput
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="Search contacts by name, email, phone..."
                  style={{ marginBottom: '1rem' }}
                />

                <div className="select-list">
                  {filteredContactsForBuilder.length === 0 ? (
                    <div className="blank-slate" style={{ minHeight: 'auto', padding: '2rem' }}>
                      <p style={{ margin: 0 }}>No contacts found matching search criteria.</p>
                    </div>
                  ) : (
                    filteredContactsForBuilder.map(c => {
                      const isSelected = formData.selectedContacts.includes(c.name);
                      return (
                        <div
                          key={c.name}
                          onClick={() => toggleContact(c.name)}
                          className={`select-item ${isSelected ? 'selected' : ''}`}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && toggleContact(c.name)}
                        >
                          <div>
                            <span style={{ fontWeight: isSelected ? 600 : 500, fontSize: '0.875rem' }}>
                              {c.contact_person_name}
                            </span>
                            <span className="text-muted" style={{ fontSize: '0.75rem', display: 'block' }}>
                              {c.contact_email || 'No email registered'}
                            </span>
                          </div>
                          <span className="text-mono badge badge-neutral">{c.phone_number}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="card card-padded">
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Megaphone size={18} color="var(--primary)" /> Broadcast Preview
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', background: 'var(--bg-muted)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <div className="flex-between" style={{ fontSize: '0.875rem' }}>
                    <span className="text-muted">Selected Groups:</span>
                    <strong>{formData.selectedGroups.length}</strong>
                  </div>
                  <div className="flex-between" style={{ fontSize: '0.875rem' }}>
                    <span className="text-muted">Direct Recipients:</span>
                    <strong>{formData.selectedContacts.length}</strong>
                  </div>
                  <div className="flex-between" style={{ fontSize: '0.875rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border)' }}>
                    <span className="text-muted">Active Template:</span>
                    <span className="text-mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                      {formData.template || 'None Selected'}
                    </span>
                  </div>
                </div>

                {formData.template && (
                  <div style={{ marginTop: '1rem' }}>
                    <span className="text-muted" style={{ fontSize: '0.8125rem', fontWeight: 600, display: 'block', marginBottom: '0.5rem' }}>
                      Message Content Segments:
                    </span>
                    <div
                      className="text-mono card card-padded"
                      style={{ whiteSpace: 'pre-wrap', lineHeight: 1.4, fontSize: '0.8125rem' }}
                    >
                      {templates.find(t => t.name === formData.template)?.template_data || ''}
                    </div>
                  </div>
                )}
              </div>

              {formData.selectedGroups.length > 0 && (
                <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', height: '360px' }}>
                  <div className="flex-between" style={{ marginBottom: '1rem' }}>
                    <div className="flex-between gap-sm">
                      <XCircle size={18} color="var(--danger)" />
                      <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Exempt Recipients</h3>
                    </div>
                    <span className="text-muted" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                      {formData.exemptedContacts.length} excluded
                    </span>
                  </div>

                  <p className="text-muted" style={{ fontSize: '0.75rem', marginTop: 0, marginBottom: '1rem', lineHeight: 1.4 }}>
                    Select specific group members you'd like to exclude from receiving this SMS campaign broadcast.
                  </p>

                  <SearchInput
                    value={exemptSearch}
                    onChange={(e) => setExemptSearch(e.target.value)}
                    placeholder="Search contacts to exclude..."
                    style={{ marginBottom: '1rem' }}
                  />

                  <div className="select-list">
                    {filteredExemptsForBuilder.length === 0 ? (
                      <div className="blank-slate" style={{ minHeight: 'auto', padding: '2rem' }}>
                        <p style={{ margin: 0 }}>No matching contacts.</p>
                      </div>
                    ) : (
                      filteredExemptsForBuilder.map(c => {
                        const isExcluded = formData.exemptedContacts.includes(c.name);
                        return (
                          <div
                            key={c.name}
                            onClick={() => toggleExemptContact(c.name)}
                            className={`select-item ${isExcluded ? 'excluded' : ''}`}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && toggleExemptContact(c.name)}
                          >
                            <div>
                              <span style={{ fontWeight: isExcluded ? 600 : 500, fontSize: '0.875rem', color: isExcluded ? 'var(--danger)' : undefined }}>
                                {c.contact_person_name}
                              </span>
                              <span className="text-muted" style={{ fontSize: '0.75rem', display: 'block' }}>
                                {c.phone_number}
                              </span>
                            </div>
                            {isExcluded && <span className="badge badge-danger">EXCLUDED</span>}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isDetailsDrawerOpen && (
        <div className="drawer-overlay">
          <div className="modal-backdrop" onClick={() => setIsDetailsDrawerOpen(false)} />
          <div className="drawer-panel">
            <button
              className="modal-close"
              onClick={() => setIsDetailsDrawerOpen(false)}
              type="button"
            >
              <X size={24} />
            </button>

            {!viewingCampaignDetails ? (
              <LoadingState message="Loading logs..." />
            ) : (
              <>
                <div style={{ marginBottom: '2rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <Megaphone size={20} color="var(--primary)" />
                    <h2 className="page-title" style={{ margin: 0 }}>Campaign Log</h2>
                  </div>
                  <p className="page-description">
                    Live audit dispatches for campaign <strong>{viewingCampaignDetails.campaign_name}</strong>.
                  </p>
                </div>

                <div className="stats-grid mb-lg">
                  <div className="stat-card">
                    <div>
                      <p className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--primary)' }}>
                        {viewingCampaignDetails.sms_status_list?.length || 0}
                      </p>
                      <p className="stat-label">Total Recipients</p>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div>
                      <p className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--success)' }}>
                        {viewingCampaignDetails.sms_status_list?.filter(s => s.status === 'Delivered').length || 0}
                      </p>
                      <p className="stat-label">Delivered</p>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div>
                      <p className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--danger)' }}>
                        {viewingCampaignDetails.sms_status_list?.filter(s => s.status === 'Fail').length || 0}
                      </p>
                      <p className="stat-label">Failed</p>
                    </div>
                  </div>
                </div>

                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Recipient Dispatch Feed</h3>

                {viewingCampaignDetails.sms_status_list?.length === 0 ? (
                  <EmptyState
                    title="No dispatches yet"
                    description="No messages have been dispatched yet. Run the campaign to view live logs."
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {viewingCampaignDetails.sms_status_list?.map((sms) => (
                      <div key={sms.name} className="card card-padded">
                        <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
                          <span className="text-mono" style={{ fontWeight: 600 }}>{sms.phone_number}</span>
                          <span className={sms.status === 'Delivered' ? 'badge badge-success' : 'badge badge-danger'}>
                            {sms.status === 'Delivered' ? 'Delivered' : 'Failed'}
                          </span>
                        </div>

                        <div
                          className="text-mono card card-padded"
                          style={{ fontSize: '0.8125rem', marginBottom: '0.5rem', background: 'var(--bg-muted)' }}
                        >
                          {sms.message}
                        </div>

                        <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                          Sent: {sms.sent_datetime}
                        </span>

                        {sms.error_message && (
                          <div className="alert-error" style={{ marginTop: '0.75rem', textAlign: 'left' }}>
                            <strong>Error:</strong> {sms.error_message}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        title="Schedule Campaign"
      >
        <form onSubmit={handleScheduleCampaignSubmit}>
          <div className="input-group" style={{ margin: 0 }}>
            <label>Broadcast Date & Time (Local Time)</label>
            <input
              type="datetime-local"
              required
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
            />
            <span className="text-muted" style={{ fontSize: '0.75rem', marginTop: '0.375rem', display: 'block' }}>
              Scheduled triggers run based on your user profile's local Indian timezone context automatically.
            </span>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Confirm Schedule
          </button>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />

    </div>
  );
};

export default Campaigns;
