import React, { useState, useEffect } from 'react';
import { Users, Plus, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getFrappeError } from '../utils/error';
import PageHeader from '../components/ui/PageHeader';
import LoadingState from '../components/ui/LoadingState';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';

const Contacts = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({ contact_person_name: '', phone_number: '', contact_email: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: null });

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
    } catch {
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
      },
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
        contact_email: contact.contact_email || '',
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
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(isEditing ? 'Contact updated!' : 'Contact added!', { id: tId });
        fetchContacts(page);
        handleCloseModal();
      } else {
        toast.error(getFrappeError(data, 'Action failed'), { id: tId });
      }
    } catch {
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
            body: JSON.stringify({ name }),
          });
          if (res.ok) {
            toast.success('Contact deleted', { id: tId });
            const newPage = contacts.length === 1 && page > 1 ? page - 1 : page;
            if (newPage !== page) setPage(newPage);
            else fetchContacts(page);
          } else {
            const data = await res.json().catch(() => ({}));
            toast.error(getFrappeError(data, 'Failed to delete'), { id: tId });
          }
        } catch {
          toast.error('Network error', { id: tId });
        }
      }
    );
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Contacts"
        description="Manage your SMS recipient directory."
        actions={
          <button className="btn btn-primary" onClick={() => handleOpenModal()} type="button">
            <Plus size={16} /> Add Contact
          </button>
        }
      />

      {loading ? (
        <LoadingState message="Loading contacts..." />
      ) : contacts.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No contacts yet"
          description="Add contacts to start building your messaging audience."
          action={
            <button className="btn btn-primary" onClick={() => handleOpenModal()} type="button">
              <Plus size={16} /> Add Your First Contact
            </button>
          }
        />
      ) : (
        <>
          <div className="card table-card">
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((contact) => (
                    <tr key={contact.name}>
                      <td><strong>{contact.contact_person_name}</strong></td>
                      <td className="text-muted">{contact.phone_number}</td>
                      <td className="text-muted">{contact.contact_email || '—'}</td>
                      <td className="text-right">
                        <button className="btn-icon primary" onClick={() => handleOpenModal(contact)} type="button" title="Edit">
                          <Edit2 size={16} />
                        </button>
                        <button className="btn-icon danger" onClick={() => handleDelete(contact.name, contact.contact_person_name)} type="button" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingContact ? 'Edit Contact' : 'Add Contact'}
      >
        <form onSubmit={handleSaveContact}>
          <div className="input-group">
            <label>Full Name *</label>
            <input
              type="text"
              placeholder="John Doe"
              required
              value={formData.contact_person_name}
              onChange={(e) => setFormData({ ...formData, contact_person_name: e.target.value })}
            />
          </div>
          <div className="input-group">
            <label>Phone Number *</label>
            <div className="phone-input-group">
              <span className="phone-prefix">+91</span>
              <input
                type="tel"
                placeholder="9876543210"
                required
                value={formData.phone_number}
                onChange={(e) => {
                  let val = e.target.value.replace(/[^\d]/g, '');
                  if (val.startsWith('91') && val.length > 10) val = val.substring(2);
                  setFormData({ ...formData, phone_number: val });
                }}
              />
            </div>
          </div>
          <div className="input-group">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="john@company.com"
              value={formData.contact_email}
              onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            {editingContact ? 'Save Changes' : 'Add Contact'}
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

export default Contacts;
