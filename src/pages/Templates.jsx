import React, { useState, useEffect } from 'react';
import { 
  Plus, Edit2, Trash2, X, ChevronLeft, ChevronRight, Search, 
  MessageSquare, FileText, CheckCircle2, AlertCircle, Copy, HelpCircle,
  LayoutGrid, List
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { getFrappeError } from '../utils/error';

const Templates = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Layout state: 'tile' or 'list'
  const [templateLayout, setTemplateLayout] = useState('tile');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [formData, setFormData] = useState({ template_name: '', template_data: '', status: 'Active' });

  // Pagination State
  const [page, setPage] = useState(1);
  const pageSize = 8; // Both views display 8 elements to perfectly avoid screen scrolling

  // Custom Confirm Modal State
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

  // Reset page to 1 when search query changes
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

  // Toggle template active/inactive status quickly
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

  // Character counting utility for SMS part limits (GSM-7 standards)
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

  // Filter templates based on Search query
  const filteredTemplates = templates.filter(tmpl => {
    const query = searchQuery.toLowerCase();
    return (
      tmpl.template_name.toLowerCase().includes(query) ||
      tmpl.template_id.toLowerCase().includes(query) ||
      tmpl.template_data.toLowerCase().includes(query)
    );
  });

  // Calculate pagination boundaries
  const totalPages = Math.ceil(filteredTemplates.length / pageSize) || 1;
  
  // Bound limit auto-correction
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

  return (
    <div className="page-container animate-in">
      <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Templates</h1>
          <p className="page-description">Design and organize reusable pre-approved SMS layout segments.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          
          {/* Layout Toggle (Tile vs List) */}
          <div style={{ 
            display: 'flex', 
            background: 'rgba(255,255,255,0.05)', 
            border: '1px solid var(--border)', 
            borderRadius: '0.75rem', 
            padding: '0.25rem',
            gap: '0.25rem'
          }}>
            <button 
              onClick={() => setTemplateLayout('tile')}
              title="Tile View"
              style={{ 
                background: templateLayout === 'tile' ? 'var(--primary)' : 'transparent',
                color: templateLayout === 'tile' ? 'white' : 'var(--text-muted)',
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
              onClick={() => setTemplateLayout('list')}
              title="List View"
              style={{ 
                background: templateLayout === 'list' ? 'var(--primary)' : 'transparent',
                color: templateLayout === 'list' ? 'white' : 'var(--text-muted)',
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

          {/* Search Bar */}
          <div style={{ position: 'relative', width: '200px' }}>
            <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search templates..." 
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

          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={18} /> Create Template
          </button>
        </div>
      </header>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading templates...</div>
      ) : filteredTemplates.length === 0 ? (
        <div className="blank-slate">
          <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '50%', marginBottom: '1rem' }}>
            <FileText size={32} color="var(--primary)" />
          </div>
          <h3>{searchQuery ? 'No Match Found' : 'No Templates Found'}</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: '1.5rem' }}>
            {searchQuery ? 'Try redefining your search keyword filter.' : 'Create templates to easily compose bulk messages.'}
          </p>
          {!searchQuery && (
            <button className="btn btn-primary" onClick={() => handleOpenModal()}>
              <Plus size={18} /> Create Your First Template
            </button>
          )}
        </div>
      ) : (
        <>
          {/* TILE VIEW */}
          {templateLayout === 'tile' && (
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', 
              gap: '1.25rem', 
              marginBottom: '1.5rem' 
            }}>
              {paginatedTemplates.map((template) => (
                <motion.div 
                  layout
                  key={template.name}
                  className="glass-card"
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    padding: '1.25rem', 
                    height: '220px', 
                    justifyContent: 'space-between',
                    border: '1px solid rgba(255,255,255,0.05)',
                    background: 'rgba(24, 24, 27, 0.6)',
                    transition: 'border 0.2s, transform 0.2s',
                    position: 'relative'
                  }}
                  whileHover={{ transform: 'translateY(-2px)', borderColor: 'var(--primary)' }}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div style={{ maxWidth: '70%' }}>
                      <h4 style={{ fontWeight: 700, fontSize: '1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-main)' }} title={template.template_name}>
                        {template.template_name}
                      </h4>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                        {template.template_id}
                      </span>
                    </div>

                    <button 
                      onClick={() => handleToggleStatus(template)}
                      title={`Click to make ${template.status === 'Active' ? 'Inactive' : 'Active'}`}
                      style={{ 
                        background: template.status === 'Active' ? 'var(--primary-light)' : 'rgba(255,255,255,0.05)',
                        color: template.status === 'Active' ? 'var(--primary)' : 'var(--text-muted)',
                        border: 'none',
                        padding: '0.25rem 0.625rem',
                        borderRadius: '50px',
                        fontSize: '0.725rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      {template.status === 'Active' && <CheckCircle2 size={12} />}
                      {template.status}
                    </button>
                  </div>

                  {/* Content Body Section */}
                  <div style={{ 
                    background: 'rgba(0,0,0,0.25)', 
                    padding: '0.75rem', 
                    borderRadius: '0.5rem', 
                    flex: 1, 
                    fontFamily: 'monospace', 
                    fontSize: '0.8rem', 
                    color: 'rgba(255,255,255,0.8)',
                    overflowY: 'auto',
                    marginBottom: '1rem',
                    lineHeight: '1.4',
                    whiteSpace: 'pre-wrap',
                    position: 'relative'
                  }} className="custom-scrollbar">
                    {template.template_data}
                  </div>

                  {/* Footer Controls */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                    <button 
                      onClick={() => copyToClipboard(template.template_data)}
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                      onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-main)'}
                      onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                    >
                      <Copy size={13} /> Copy Data
                    </button>

                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                      <button 
                        onClick={() => handleOpenModal(template)}
                        title="Edit Template"
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', transition: 'color 0.2s' }}
                        onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary)'}
                        onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(template)}
                        title="Delete Template"
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', transition: 'color 0.2s' }}
                        onMouseOver={(e) => e.currentTarget.style.color = '#ef4444'}
                        onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* LIST VIEW */}
          {templateLayout === 'list' && (
            <div className="glass-card" style={{ overflow: 'hidden', marginBottom: '1.5rem' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(0,0,0,0.2)' }}>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Template Name</th>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Template ID</th>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Message Content</th>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Status</th>
                      <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTemplates.map((template) => (
                      <tr key={template.name} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '1.25rem 1.5rem', fontWeight: 600 }}>{template.template_name}</td>
                        <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{template.template_id}</td>
                        <td style={{ padding: '1.25rem 1.5rem', maxWidth: '320px' }}>
                          <div style={{ 
                            whiteSpace: 'nowrap', 
                            overflow: 'hidden', 
                            textOverflow: 'ellipsis', 
                            fontFamily: 'monospace', 
                            fontSize: '0.85rem',
                            background: 'rgba(0,0,0,0.15)',
                            padding: '0.375rem 0.75rem',
                            borderRadius: '0.375rem',
                            border: '1px solid rgba(255,255,255,0.02)',
                            color: 'rgba(255,255,255,0.75)'
                          }} title={template.template_data}>
                            {template.template_data}
                          </div>
                        </td>
                        <td style={{ padding: '1.25rem 1.5rem' }}>
                          <button 
                            onClick={() => handleToggleStatus(template)}
                            title={`Click to make ${template.status === 'Active' ? 'Inactive' : 'Active'}`}
                            style={{ 
                              background: template.status === 'Active' ? 'var(--primary-light)' : 'rgba(255,255,255,0.05)',
                              color: template.status === 'Active' ? 'var(--primary)' : 'var(--text-muted)',
                              border: 'none',
                              padding: '0.25rem 0.625rem',
                              borderRadius: '50px',
                              fontSize: '0.725rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}
                          >
                            {template.status === 'Active' && <CheckCircle2 size={12} />}
                            {template.status}
                          </button>
                        </td>
                        <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                          <button 
                            onClick={() => copyToClipboard(template.template_data)}
                            title="Copy Data"
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginRight: '1rem', transition: 'color 0.2s' }}
                            onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-main)'}
                            onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                          >
                            <Copy size={16} />
                          </button>
                          <button 
                            onClick={() => handleOpenModal(template)}
                            title="Edit Template"
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginRight: '1rem', transition: 'color 0.2s' }}
                            onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary)'}
                            onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                          >
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => handleDelete(template)}
                            title="Delete Template"
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', transition: 'color 0.2s' }}
                            onMouseOver={(e) => e.currentTarget.style.color = '#ef4444'}
                            onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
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

      {/* Creation / Editing Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
              onClick={handleCloseModal}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-card custom-scrollbar"
              style={{ 
                position: 'relative', 
                width: '100%', 
                maxWidth: '460px', 
                maxHeight: '90vh', // Keeps the modal centered vertically and prevents top/bottom bleed!
                overflowY: 'auto', // Dynamic internal scrolling if screen height is constrained
                padding: '2rem', 
                zIndex: 51, 
                background: 'rgba(24, 24, 27, 0.96)',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '1.25rem'
              }}
            >
              <button 
                onClick={handleCloseModal}
                style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', zIndex: 2 }}
              >
                <X size={20} />
              </button>
              
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.25rem', color: 'var(--text-main)' }}>
                {editingTemplate ? 'Edit Template' : 'Create Template'}
              </h2>

              <form onSubmit={handleSaveTemplate} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                
                {/* Template Name Block */}
                <div className="input-group" style={{ margin: 0 }}>
                  <label>Template Name *</label>
                  <input 
                    type="text" 
                    placeholder="Welcome Greetings Campaign" 
                    required 
                    disabled={!!editingTemplate}
                    value={formData.template_name}
                    onChange={(e) => setFormData({ ...formData, template_name: e.target.value })}
                    style={{ 
                      paddingLeft: '1rem', 
                      background: editingTemplate ? 'rgba(255,255,255,0.02)' : 'rgba(9, 9, 11, 0.5)',
                      cursor: editingTemplate ? 'not-allowed' : 'text',
                      opacity: editingTemplate ? 0.7 : 1
                    }}
                  />
                  {editingTemplate && (
                    <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                      Template name cannot be modified once registered on the network.
                    </span>
                  )}
                </div>

                {/* Template Content text area */}
                <div className="input-group" style={{ margin: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <label style={{ margin: 0 }}>Template Content *</label>
                    <span style={{ fontSize: '0.725rem', color: stats.parts > 1 ? 'var(--primary)' : 'var(--text-muted)' }}>
                      {formData.template_data.length} chars / {stats.parts} SMS part{stats.parts !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <textarea 
                    placeholder="Hello {name}, thank you for registering! Your code is {otp}." 
                    required 
                    rows={5}
                    value={formData.template_data}
                    onChange={(e) => setFormData({ ...formData, template_data: e.target.value })}
                    style={{ 
                      width: '100%',
                      padding: '1rem',
                      background: 'rgba(9, 9, 11, 0.5)',
                      border: '1px solid var(--border)',
                      borderRadius: '0.75rem',
                      color: 'white',
                      fontSize: '0.9rem',
                      fontFamily: 'monospace',
                      outline: 'none',
                      resize: 'none',
                      lineHeight: '1.4'
                    }}
                  />
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'flex-start', 
                    gap: '0.375rem', 
                    marginTop: '0.5rem', 
                    fontSize: '0.75rem', 
                    color: 'var(--text-muted)',
                    background: 'rgba(255,255,255,0.02)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '0.5rem'
                  }}>
                    <HelpCircle size={14} color="var(--primary)" style={{ flexShrink: 0, marginTop: '1px' }} />
                    <span>
                      Use curly brackets like <strong>{`{name}`}</strong>, <strong>{`{otp}`}</strong> or custom variables. They will resolve dynamically at broadcast!
                    </span>
                  </div>
                </div>

                {/* Status Selection */}
                <div className="input-group" style={{ margin: 0 }}>
                  <label>Status</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    style={{ 
                      width: '100%', 
                      padding: '0.875rem 1rem', 
                      background: 'rgba(9, 9, 11, 0.5)', 
                      border: '1px solid var(--border)', 
                      borderRadius: '0.75rem', 
                      color: 'white',
                      fontSize: '0.9rem',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="Active" style={{ background: '#18181b', color: 'white' }}>Active</option>
                    <option value="Inactive" style={{ background: '#18181b', color: 'white' }}>Inactive</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
                  {editingTemplate ? 'Save Changes' : 'Create Template'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Reusable Confirm Modal */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
              onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-card"
              style={{ 
                position: 'relative', 
                width: '100%', 
                maxWidth: '400px', 
                padding: '2rem', 
                zIndex: 101, 
                background: 'rgba(24, 24, 27, 0.98)', 
                textAlign: 'center',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)'
              }}
            >
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-main)' }}>
                {confirmModal.title}
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', marginBottom: '1.75rem', lineHeight: '1.5' }}>
                {confirmModal.message}
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                <button 
                  className="btn" 
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-main)', flex: 1 }}
                >
                  Cancel
                </button>
                <button 
                  className="btn" 
                  onClick={confirmModal.onConfirm}
                  style={{ background: '#ef4444', color: 'white', flex: 1 }}
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Templates;
