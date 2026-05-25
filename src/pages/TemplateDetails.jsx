import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Save, Trash2, Copy, FileText, CheckCircle2,
  AlertTriangle, HelpCircle, Code, Info, Check, Eye
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getFrappeError } from '../utils/error';
import PageHeader from '../components/ui/PageHeader';
import LoadingState from '../components/ui/LoadingState';
import ConfirmModal from '../components/ui/ConfirmModal';

const TemplateDetails = () => {
  const { templateId } = useParams();
  const navigate = useNavigate();

  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ template_data: '', status: 'Active' });
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  useEffect(() => {
    fetchTemplateDetails();
  }, [templateId]);

  const fetchTemplateDetails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/method/sms.sms.templates_api.get_template?template_id=${templateId}`);
      const data = await res.json();
      if (res.ok && data.message) {
        setTemplate(data.message);
        setFormData({
          template_data: data.message.template_data || '',
          status: data.message.status || 'Active'
        });
      } else {
        toast.error(getFrappeError(data, 'Template not found'));
        navigate('/templates');
      }
    } catch (err) {
      toast.error('Failed to load template details');
      navigate('/templates');
    } finally {
      setLoading(false);
    }
  };

  const getGsmStats = (text) => {
    const charCount = text.length;
    if (charCount === 0) return { parts: 0, limit: 160, remaining: 160 };
    if (charCount <= 160) return { parts: 1, limit: 160, remaining: 160 - charCount };
    const parts = Math.ceil(charCount / 153);
    const limit = parts * 153;
    const remaining = limit - charCount;
    return { parts, limit, remaining };
  };

  const insertPlaceholder = (placeholder) => {
    const textarea = document.getElementById('template-textarea');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = formData.template_data;
    const newText = text.substring(0, start) + placeholder + text.substring(end);
    setFormData({ ...formData, template_data: newText });
    
    // Set focus and cursor position back to textarea
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + placeholder.length, start + placeholder.length);
    }, 0);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.template_data.trim()) {
      toast.error('Template content cannot be empty.');
      return;
    }

    setSaving(true);
    const tId = toast.loading('Saving changes...');
    try {
      const res = await fetch('/api/method/sms.sms.templates_api.update_template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          template_id: templateId,
          template_data: formData.template_data,
          status: formData.status
        })
      });
      const data = await res.json();

      if (res.ok) {
        toast.success('Template saved successfully!', { id: tId });
        setTemplate(prev => ({
          ...prev,
          template_data: formData.template_data,
          status: formData.status
        }));
      } else {
        toast.error(getFrappeError(data, 'Failed to update template'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const tId = toast.loading('Deleting template...');
    try {
      const res = await fetch('/api/method/sms.sms.templates_api.delete_template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template_id: templateId })
      });
      if (res.ok) {
        toast.success('Template deleted successfully', { id: tId });
        navigate('/templates');
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(getFrappeError(data, 'Failed to delete template'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    } finally {
      setIsDeleteModalOpen(false);
    }
  };

  const copyToClipboard = (text, message = 'Copied to clipboard!') => {
    navigator.clipboard.writeText(text);
    toast.success(message);
  };

  if (loading) {
    return <LoadingState message="Fetching template details..." />;
  }

  if (!template) return null;

  const stats = getGsmStats(formData.template_data);
  const commonPlaceholders = [
    { label: 'Recipient Name', value: '{name}' },
    { label: 'One-Time PIN', value: '{otp}' },
    { label: 'Company Name', value: '{company}' },
    { label: 'Date/Time', value: '{date}' },
    { label: 'Link URL', value: '{link}' }
  ];

  const hasPendingChanges = 
    formData.template_data !== template.template_data || 
    formData.status !== template.status;

  return (
    <div className="page-container">
      {/* Breadcrumb Navigation */}
      <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center' }}>
        <Link 
          to="/templates" 
          style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '0.375rem', 
            color: 'var(--text-secondary)', 
            textDecoration: 'none',
            fontSize: '0.875rem',
            fontWeight: 500,
            transition: 'color var(--transition)'
          }}
          className="hover-primary"
        >
          <ArrowLeft size={16} /> Back to Templates
        </Link>
      </div>

      <PageHeader
        title={template.template_name}
        description={`Manage and optimize message payloads for template ${template.template_id}`}
        actions={
          <div className="gap-sm" style={{ display: 'flex' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/templates')}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger btn-ghost"
              onClick={() => setIsDeleteModalOpen(true)}
              title="Delete Template"
            >
              <Trash2 size={16} /> Delete
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!hasPendingChanges || saving}
              onClick={handleSave}
            >
              <Save size={16} /> Save Changes
            </button>
          </div>
        }
      />

      <div 
        style={{ 
          display: 'grid', 
          gridTemplateColumns: '1fr', 
          gap: '1.5rem',
          marginTop: '1rem'
        }}
        className="details-grid-responsive"
      >
        {/* We can enforce two-column layout on medium screens via CSS inline-styles/media query effect */}
        <div 
          style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', 
            gap: '1.5rem',
            alignItems: 'start'
          }}
        >
          {/* Left Column: Editor & Dynamic Placeholder Helper */}
          <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={18} style={{ color: 'var(--primary)' }} />
                Template Message Body
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Draft your text message payload below. Dynamic variables will auto-resolve during broadcast dispatch.
              </p>
            </div>

            <div className="input-group" style={{ margin: 0 }}>
              <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                <label style={{ margin: 0, fontSize: '0.8125rem', fontWeight: 600 }}>Message Content *</label>
                <span
                  className={stats.parts > 1 ? 'badge badge-primary' : 'badge badge-neutral'}
                  style={{ fontSize: '0.75rem' }}
                >
                  {formData.template_data.length} chars / {stats.parts} SMS part{stats.parts !== 1 ? 's' : ''}
                </span>
              </div>
              <textarea
                id="template-textarea"
                className="text-mono custom-scrollbar"
                placeholder="Hello {name}, thank you for registering! Your code is {otp}."
                required
                rows={8}
                value={formData.template_data}
                onChange={(e) => setFormData({ ...formData, template_data: e.target.value })}
                style={{ 
                  resize: 'none',
                  fontSize: '0.9rem',
                  lineHeight: '1.5',
                  padding: '1rem',
                  borderRadius: 'var(--radius-lg)',
                  background: 'var(--bg-app)',
                  borderColor: 'var(--border-strong)'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.375rem' }}>
                {stats.remaining} characters remaining in the current part.
              </div>
            </div>

            {/* Quick Placeholders Panel */}
            <div style={{ background: 'var(--bg-muted)', padding: '1rem', borderRadius: 'var(--radius-lg)' }}>
              <h4 style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.75rem' }}>
                <Code size={14} style={{ color: 'var(--primary)' }} />
                Dynamic Variable Helper
              </h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', lineHeight: '1.4' }}>
                Click a placeholder tag below to insert it at your current cursor position:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {commonPlaceholders.map((ph) => (
                  <button
                    key={ph.value}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => insertPlaceholder(ph.value)}
                    style={{ 
                      fontSize: '0.75rem', 
                      padding: '0.375rem 0.625rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-card)',
                      borderColor: 'var(--border)'
                    }}
                    title={`Insert ${ph.value}`}
                  >
                    <strong style={{ color: 'var(--primary)' }}>{ph.value}</strong>
                    <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginLeft: '0.25rem' }}>({ph.label})</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Meta Info & Status Control */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Meta Card */}
            <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-main)' }}>
                  Template Metadata
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                    Template Network ID
                  </span>
                  <div className="flex-between" style={{ background: 'var(--bg-app)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                    <span className="text-mono" style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-main)' }}>
                      {template.template_id}
                    </span>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => copyToClipboard(template.template_id, 'Template ID copied!')}
                      title="Copy Template ID"
                      style={{ padding: '0.25rem' }}
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                    Account Client / Owner
                  </span>
                  <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-main)' }}>
                    {template.client}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.375rem' }}>
                    Distribution Status
                  </span>
                  <div style={{ width: '100%' }}>
                    <select
                      className="form-select"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      style={{ 
                        padding: '0.5rem 0.75rem',
                        fontSize: '0.875rem',
                        borderRadius: 'var(--radius-md)',
                        borderColor: 'var(--border-strong)',
                        background: 'var(--bg-card)'
                      }}
                    >
                      <option value="Active">🟢 Active (Available for broadcasts)</option>
                      <option value="Inactive">🔴 Inactive (Paused / Draft)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Compliance Info Card */}
            <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', borderLeft: '3px solid var(--primary)' }}>
              <h4 style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Info size={15} style={{ color: 'var(--primary)' }} />
                Rules & Best Practices
              </h4>
              <ul style={{ paddingLeft: '1.25rem', fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.5rem', lineHeight: '1.4' }}>
                <li>
                  Placeholders are case-sensitive and must be formatted exactly as <code>{`{variable}`}</code>.
                </li>
                <li>
                  Double check spelling of variables. Unrecognized brackets will be sent as plain text.
                </li>
                <li>
                  Messages exceeding 160 characters are automatically split into multi-part messages, incurring extra billing units.
                </li>
                <li>
                  Ensure your template meets country-specific SMS regulations.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Campaign Template"
        message={`Are you sure you want to permanently delete the template "${template.template_name}"? This action cannot be undone and will prevent campaigns from using it.`}
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
        confirmLabel="Delete Permanently"
      />
    </div>
  );
};

export default TemplateDetails;
