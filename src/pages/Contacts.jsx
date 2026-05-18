import React, { useState, useEffect } from 'react';
import { Users, Plus, Edit2, Trash2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { getFrappeError } from '../utils/error';

const Contacts = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({ contact_person_name: '', phone_number: '', contact_email: '' });
  
  // Pagination State
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 8; // Tailored to fit standard screens without vertical scrolling

  // Custom Confirm Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null
  });

  useEffect(() => {
    fetchContacts(page);
  }, [page]);

  const fetchContacts = async (pageNum = 1) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/method/sms.sms.contact.api.get_contacts?page=${pageNum}&page_size=${pageSize}`);
      const data = await res.json();
      if (res.ok && data.message) {
        const sorted = (data.message.contacts || []).sort((a, b) => 
          a.contact_person_name.localeCompare(b.contact_person_name)
        );
        setContacts(sorted);
        setTotalPages(data.message.total_pages || 1);
        setPage(data.message.page || 1);
      }
    } catch (err) {
      toast.error('Failed to load contacts');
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

  const handleOpenModal = (contact = null) => {
    if (contact) {
      setEditingContact(contact);
      let phone = contact.phone_number || '';
      if (phone.startsWith('+91')) phone = phone.substring(3);
      else if (phone.startsWith('91') && phone.length > 10) phone = phone.substring(2);
      
      setFormData({
        contact_person_name: contact.contact_person_name || '',
        phone_number: phone,
        contact_email: contact.contact_email || ''
      });
    } else {
      setEditingContact(null);
      setFormData({ contact_person_name: '', phone_number: '', contact_email: '' });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingContact(null);
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    if (formData.phone_number.length !== 10) {
      toast.error('Phone number must contain exactly 10 digits after +91.');
      return;
    }

    const isEditing = !!editingContact;
    const url = isEditing 
      ? '/api/method/sms.sms.contact.api.update_contact'
      : '/api/method/sms.sms.contact.api.add_contact';
      
    const payloadData = { ...formData, phone_number: '+91' + formData.phone_number };
    const payload = isEditing ? { name: editingContact.name, ...payloadData } : payloadData;

    const tId = toast.loading(isEditing ? 'Updating contact...' : 'Adding contact...');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      if (res.ok) {
        toast.success(isEditing ? 'Contact updated!' : 'Contact added!', { id: tId });
        fetchContacts(page);
        handleCloseModal();
      } else {
        toast.error(getFrappeError(data, 'Action failed'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    }
  };

  const handleDelete = (name, personName) => {
    showConfirm(
      'Delete Contact',
      `Are you sure you want to permanently delete "${personName}"? This action cannot be undone.`,
      async () => {
        const tId = toast.loading('Deleting contact...');
        try {
          const res = await fetch('/api/method/sms.sms.contact.api.delete_contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
          });
          if (res.ok) {
            toast.success('Contact deleted', { id: tId });
            const newPage = (contacts.length === 1 && page > 1) ? page - 1 : page;
            if (newPage !== page) setPage(newPage);
            else fetchContacts(page);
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

  return (
    <div className="page-container animate-in">
      <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="page-description">Manage your campaign contacts here.</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={18} /> Add Contact
        </button>
      </header>

      {loading ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading contacts...</div>
      ) : contacts.length === 0 ? (
        <div className="blank-slate">
          <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '50%', marginBottom: '1rem' }}>
            <Users size={32} color="var(--primary)" />
          </div>
          <h3>No Contacts Found</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: '1.5rem' }}>Import or create contacts to get started.</p>
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={18} /> Add Your First Contact
          </button>
        </div>
      ) : (
        <>
          <div className="glass-card" style={{ overflow: 'hidden', marginBottom: '1.5rem' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(0,0,0,0.2)' }}>
                    <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Name</th>
                    <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Phone</th>
                    <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Email</th>
                    <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((contact) => (
                    <tr key={contact.name} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      <td style={{ padding: '1.25rem 1.5rem', fontWeight: 500 }}>{contact.contact_person_name}</td>
                      <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{contact.phone_number}</td>
                      <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{contact.contact_email || '-'}</td>
                      <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                        <button 
                          onClick={() => handleOpenModal(contact)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginRight: '1rem', transition: 'color 0.2s' }}
                          onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary)'}
                          onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => handleDelete(contact.name, contact.contact_person_name)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', transition: 'color 0.2s' }}
                          onMouseOver={(e) => e.currentTarget.style.color = '#ef4444'}
                          onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Controls */}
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

      {/* Modal */}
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
                maxWidth: '400px', 
                maxHeight: '90vh', 
                overflowY: 'auto', 
                padding: '2rem', 
                zIndex: 51, 
                background: 'rgba(24, 24, 27, 0.95)',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <button 
                onClick={handleCloseModal}
                style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
              
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.5rem' }}>
                {editingContact ? 'Edit Contact' : 'Add Contact'}
              </h2>

              <form onSubmit={handleSaveContact}>
                <div className="input-group">
                  <label>Full Name *</label>
                  <input 
                    type="text" 
                    placeholder="John Doe" 
                    required 
                    value={formData.contact_person_name}
                    onChange={(e) => setFormData({...formData, contact_person_name: e.target.value})}
                    style={{ paddingLeft: '1rem' }}
                  />
                </div>
                <div className="input-group">
                  <label>Phone Number *</label>
                  <div style={{ display: 'flex', background: 'rgba(9, 9, 11, 0.5)', border: '1px solid var(--border)', borderRadius: '0.75rem', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', padding: '0 1rem', background: 'rgba(255,255,255,0.05)', borderRight: '1px solid var(--border)', color: 'var(--text-main)', fontWeight: 500 }}>
                      <span style={{ marginRight: '0.5rem', fontSize: '1.25rem' }}>🇮🇳</span> +91
                    </div>
                    <input 
                      type="tel" 
                      placeholder="82204 42111" 
                      required 
                      value={formData.phone_number}
                      onChange={(e) => {
                        let val = e.target.value.replace(/[^\d]/g, '');
                        if (val.startsWith('91') && val.length > 10) val = val.substring(2);
                        setFormData({...formData, phone_number: val});
                      }}
                      style={{ border: 'none', background: 'transparent', borderRadius: 0, padding: '0.875rem 1rem', flex: 1, color: 'white', fontSize: '1rem', outline: 'none' }}
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Email Address</label>
                  <input 
                    type="email" 
                    placeholder="john@example.com" 
                    value={formData.contact_email}
                    onChange={(e) => setFormData({...formData, contact_email: e.target.value})}
                    style={{ paddingLeft: '1rem' }}
                  />
                </div>
                
                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
                  {editingContact ? 'Save Changes' : 'Add Contact'}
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

export default Contacts;
