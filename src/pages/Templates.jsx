import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Edit2, Trash2, FileText, CheckCircle2, Copy, HelpCircle,
  LayoutGrid, List, Eye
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

const Templates = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [templateLayout, setTemplateLayout] = useState('tile');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [formData, setFormData] = useState({ template_name: '', template_data: '', status: 'Active' });

  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null
  });

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/method/sms.sms.templates_api.get_templates');
      const data = await res.json();
      if (res.ok && data.message) {
        const sorted = (data.message || []).sort((a, b) =>
          a.template_name.localeCompare(b.template_name)
        );
        setTemplates(sorted);
      }
    } catch (err) {
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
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

  const handleOpenModal = (template = null) => {
    if (template) {
      setEditingTemplate(template);
      setFormData({
        template_name: template.template_name || '',
        template_data: template.template_data || '',
        status: template.status || 'Active'
      });
    } else {
      setEditingTemplate(null);
      setFormData({ template_name: '', template_data: '', status: 'Active' });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingTemplate(null);
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (!formData.template_name.trim() || !formData.template_data.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }

    const isEditing = !!editingTemplate;
    const url = isEditing
      ? '/api/method/sms.sms.templates_api.update_template'
      : '/api/method/sms.sms.templates_api.create_template';

    const payload = isEditing
      ? { template_id: editingTemplate.template_id, template_data: formData.template_data, status: formData.status }
      : { template_name: formData.template_name, template_data: formData.template_data, status: formData.status };

    const tId = toast.loading(isEditing ? 'Updating template...' : 'Creating template...');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        toast.success(isEditing ? 'Template updated!' : 'Template created!', { id: tId });
        fetchTemplates();
        handleCloseModal();
      } else {
        toast.error(getFrappeError(data, 'Action failed'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    }
  };

  const handleDelete = (template) => {
    showConfirm(
      'Delete Template',
      `Are you sure you want to permanently delete the template "${template.template_name}"? This action cannot be undone.`,
      async () => {
        const tId = toast.loading('Deleting template...');
        try {
          const res = await fetch('/api/method/sms.sms.templates_api.delete_template', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ template_id: template.template_id })
          });
          if (res.ok) {
            toast.success('Template deleted', { id: tId });
            fetchTemplates();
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

  const handleToggleStatus = async (template) => {
    const nextStatus = template.status === 'Active' ? 'Inactive' : 'Active';
    const tId = toast.loading(`Setting status to ${nextStatus}...`);
    try {
      const res = await fetch('/api/method/sms.sms.templates_api.update_template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          template_id: template.template_id,
          status: nextStatus
        })
      });
      if (res.ok) {
        toast.success(`Template is now ${nextStatus}!`, { id: tId });
        fetchTemplates();
      } else {
        const data = await res.json();
        toast.error(getFrappeError(data, 'Failed to update status'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    }
  };

  const getGsmStats = (text) => {
    const charCount = text.length;
    if (charCount === 0) return { parts: 0, limit: 160 };
    if (charCount <= 160) return { parts: 1, limit: 160 };
    const parts = Math.ceil(charCount / 153);
    return { parts, limit: parts * 153 };
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Template content copied!');
  };

  const filteredTemplates = templates.filter(tmpl => {
    const query = searchQuery.toLowerCase();
    return (
      tmpl.template_name.toLowerCase().includes(query) ||
      tmpl.template_id.toLowerCase().includes(query) ||
      tmpl.template_data.toLowerCase().includes(query)
    );
  });

  const totalPages = Math.ceil(filteredTemplates.length / pageSize) || 1;

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [filteredTemplates.length, totalPages, page]);

  const paginatedTemplates = filteredTemplates.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const stats = getGsmStats(formData.template_data);

  const renderStatusBadge = (template) => (
    <button
      type="button"
      className={`badge ${template.status === 'Active' ? 'badge-primary' : 'badge-neutral'}`}
      onClick={() => handleToggleStatus(template)}
      title={`Click to make ${template.status === 'Active' ? 'Inactive' : 'Active'}`}
      style={{ cursor: 'pointer', border: 'none' }}
    >
      {template.status === 'Active' && <CheckCircle2 size={12} />}
      {template.status}
    </button>
  );

  return (
    <div className="page-container">
      <PageHeader
        title="Templates"
        description="Design and organize reusable pre-approved SMS layout segments."
        actions={
          <>
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-btn ${templateLayout === 'tile' ? 'active' : ''}`}
                onClick={() => setTemplateLayout('tile')}
                title="Tile View"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`segmented-btn ${templateLayout === 'list' ? 'active' : ''}`}
                onClick={() => setTemplateLayout('list')}
                title="List View"
              >
                <List size={16} />
              </button>
            </div>

            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates..."
              style={{ width: '200px' }}
            />

            <button className="btn btn-primary" onClick={() => handleOpenModal()} type="button">
              <Plus size={16} /> Create Template
            </button>
          </>
        }
      />

      {loading ? (
        <LoadingState message="Loading templates..." />
      ) : filteredTemplates.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={searchQuery ? 'No Match Found' : 'No Templates Found'}
          description={
            searchQuery
              ? 'Try redefining your search keyword filter.'
              : 'Create templates to easily compose bulk messages.'
          }
          action={
            !searchQuery && (
              <button className="btn btn-primary" onClick={() => handleOpenModal()} type="button">
                <Plus size={16} /> Create Your First Template
              </button>
            )
          }
        />
      ) : (
        <>
          {templateLayout === 'tile' && (
            <div className="tile-grid">
              {paginatedTemplates.map((template) => (
                <div
                  key={template.name}
                  className="tile-card"
                  style={{ height: '230px', justifyContent: 'space-between' }}
                >
                  <div className="flex-between" style={{ alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div style={{ maxWidth: '70%' }}>
                      <h4
                        style={{ fontWeight: 700, fontSize: '1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                        title={template.template_name}
                      >
                        <Link to={`/templates/${template.template_id}`} style={{ textDecoration: 'none', color: 'inherit' }} className="hover-primary">
                          {template.template_name}
                        </Link>
                      </h4>
                      <span className="text-mono text-muted">{template.template_id}</span>
                    </div>
                    {renderStatusBadge(template)}
                  </div>

                  <Link
                    to={`/templates/${template.template_id}`}
                    style={{
                      background: 'var(--bg-muted)',
                      padding: '1.25rem',
                      borderRadius: 'var(--radius-md)',
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '1rem',
                      border: '1px dashed var(--border-strong)',
                      color: 'var(--text-secondary)',
                      gap: '0.375rem',
                      textDecoration: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <FileText size={20} style={{ color: 'var(--primary)', opacity: 0.8 }} />
                    <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>View Template Data</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Click to view details</span>
                  </Link>

                  <div className="flex-between" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border)' }}>
                    <Link
                      to={`/templates/${template.template_id}`}
                      className="btn btn-ghost btn-sm"
                      style={{ textDecoration: 'none', color: 'var(--primary)', display: 'inline-flex', alignItems: 'center' }}
                    >
                      <Eye size={13} style={{ marginRight: '4px' }} /> View Details
                    </Link>

                    <div className="gap-sm" style={{ display: 'flex' }}>
                      <button
                        type="button"
                        className="btn-icon danger"
                        onClick={() => handleDelete(template)}
                        title="Delete Template"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {templateLayout === 'list' && (
            <div className="card table-card">
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Template Name</th>
                      <th>Template ID</th>
                      <th>Message Content</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTemplates.map((template) => (
                      <tr key={template.name}>
                        <td>
                          <Link to={`/templates/${template.template_id}`} className="table-link">
                            {template.template_name}
                          </Link>
                        </td>
                        <td className="text-mono text-muted">{template.template_id}</td>
                        <td style={{ maxWidth: '320px' }}>
                          <span className="text-muted" style={{ fontStyle: 'italic', fontSize: '0.8125rem' }}>
                            Load details to view content
                          </span>
                        </td>
                        <td>{renderStatusBadge(template)}</td>
                        <td className="text-right">
                          <Link
                            to={`/templates/${template.template_id}`}
                            className="btn-icon primary"
                            title="View & Edit"
                          >
                            <Eye size={16} />
                          </Link>
                          <button
                            type="button"
                            className="btn-icon danger"
                            onClick={() => handleDelete(template)}
                            title="Delete Template"
                          >
                            <Trash2 size={16} />
                          </button>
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

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingTemplate ? 'Edit Template' : 'Create Template'}
        size="md"
      >
        <form onSubmit={handleSaveTemplate}>
          <div className="input-group">
            <label>Template Name *</label>
            <input
              type="text"
              placeholder="Welcome Greetings Campaign"
              required
              disabled={!!editingTemplate}
              value={formData.template_name}
              onChange={(e) => setFormData({ ...formData, template_name: e.target.value })}
            />
            {editingTemplate && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'block' }}>
                Template name cannot be modified once registered on the network.
              </span>
            )}
          </div>

          <div className="input-group">
            <div className="flex-between" style={{ marginBottom: '0.375rem' }}>
              <label style={{ margin: 0 }}>Template Content *</label>
              <span
                className={stats.parts > 1 ? 'badge badge-primary' : ''}
                style={stats.parts <= 1 ? { fontSize: '0.75rem', color: 'var(--text-muted)' } : undefined}
              >
                {formData.template_data.length} chars / {stats.parts} SMS part{stats.parts !== 1 ? 's' : ''}
              </span>
            </div>
            <textarea
              className="text-mono"
              placeholder="Hello {name}, thank you for registering! Your code is {otp}."
              required
              rows={5}
              value={formData.template_data}
              onChange={(e) => setFormData({ ...formData, template_data: e.target.value })}
              style={{ resize: 'none' }}
            />
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.375rem',
                marginTop: '0.5rem',
                fontSize: '0.75rem',
                color: 'var(--text-secondary)',
                background: 'var(--bg-muted)',
                padding: '0.5rem 0.75rem',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <HelpCircle size={14} color="var(--primary)" style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>
                Use curly brackets like <strong>{`{name}`}</strong>, <strong>{`{otp}`}</strong> or custom variables. They will resolve dynamically at broadcast!
              </span>
            </div>
          </div>

          <div className="input-group">
            <label>Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            {editingTemplate ? 'Save Changes' : 'Create Template'}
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

export default Templates;
