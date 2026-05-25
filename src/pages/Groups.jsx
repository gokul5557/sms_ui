import React, { useState, useEffect } from 'react';
import {
  FolderHeart, Plus, Edit2, Trash2, Users, ArrowLeft, UserMinus, UserPlus,
  Clock, ShieldCheck, CheckSquare, Square,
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

const Groups = () => {
  const [view, setView] = useState('list'); // 'list' or 'detail'
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [formData, setFormData] = useState({ group_name: '' });

  // Pagination State (Groups List)
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 8;

  // Group Detail State
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupContacts, setGroupContacts] = useState([]); // List of contact document names
  const [allContacts, setAllContacts] = useState([]); // All available client contacts
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

  // Group Member List Pagination State
  const [memberPage, setMemberPage] = useState(1);
  const memberPageSize = 8; // Perfectly sized to prevent page scrolling

  // Add Member Modal State
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [addMemberSearch, setAddMemberSearch] = useState('');

  // Bulk Select State
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState([]); // Array of contact document names

  // Custom Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
  });

  useEffect(() => {
    if (view === 'list') {
      fetchGroups(page);
    }
  }, [page, view]);

  // Reset member page when search query changes
  useEffect(() => {
    setMemberPage(1);
  }, [memberSearch]);

  const fetchGroups = async (pageNum = 1) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/method/sms.sms.group.api.get_groups?page=${pageNum}&page_size=${pageSize}`);
      const data = await res.json();
      if (res.ok && data.message) {
        const sorted = (data.message.groups || []).sort((a, b) =>
          a.group_name.localeCompare(b.group_name)
        );
        setGroups(sorted);
        setTotalPages(data.message.total_pages || 1);
        setPage(data.message.page || 1);
      }
    } catch (err) {
      toast.error('Failed to load groups');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllContacts = async () => {
    try {
      const res = await fetch('/api/method/sms.sms.contact.api.get_contacts?page=1&page_size=500');
      const data = await res.json();
      if (res.ok && data.message) {
        setAllContacts(data.message.contacts || []);
      }
    } catch (err) {
      console.error('Failed to load contacts', err);
    }
  };

  // Custom confirmation trigger helper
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

  // Open detailed view of a group
  const handleOpenDetail = async (group) => {
    setView('detail');
    setSelectedGroup(group);
    setGroupContacts([]);
    setLoadingDetail(true);
    setMemberSearch('');
    setIsSelectMode(false);
    setSelectedMembers([]);
    setMemberPage(1);

    try {
      // 1. Fetch current group members
      const res = await fetch(`/api/method/sms.sms.group.api.get_group?name=${group.name}`);
      const data = await res.json();
      if (res.ok && data.message) {
        setGroupContacts(data.message.contacts || []);
        // update selectedGroup to have the full detail
        setSelectedGroup(prev => ({
          ...prev,
          contact_count: data.message.contact_count,
          creation: data.message.creation,
        }));
      }

      // 2. Fetch all contacts for lookup/adds
      await fetchAllContacts();
    } catch (err) {
      toast.error('Failed to load group details');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleOpenModal = (group = null) => {
    if (group) {
      setEditingGroup(group);
      setFormData({ group_name: group.group_name || '' });
    } else {
      setEditingGroup(null);
      setFormData({ group_name: '' });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingGroup(null);
  };

  const handleSaveGroup = async (e) => {
    e.preventDefault();
    if (!formData.group_name.trim()) return;

    const isEditing = !!editingGroup;
    const url = isEditing
      ? '/api/method/sms.sms.group.api.update_group'
      : '/api/method/sms.sms.group.api.create_group';

    const payload = isEditing
      ? { name: editingGroup.name, group_name: formData.group_name }
      : { group_name: formData.group_name };

    const tId = toast.loading(isEditing ? 'Updating group...' : 'Creating group...');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok) {
        toast.success(isEditing ? 'Group updated!' : 'Group created!', { id: tId });
        if (view === 'detail' && selectedGroup) {
          // If we renamed while inside detail view, update state
          setSelectedGroup(prev => ({ ...prev, group_name: formData.group_name }));
        }
        fetchGroups(page);
        handleCloseModal();
      } else {
        toast.error(getFrappeError(data, 'Action failed'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    }
  };

  const handleDelete = (name) => {
    showConfirm(
      'Delete Group',
      `Are you sure you want to permanently delete the group "${name}"? This action cannot be undone.`,
      async () => {
        const tId = toast.loading('Deleting group...');
        try {
          const res = await fetch('/api/method/sms.sms.group.api.delete_group', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
          });
          if (res.ok) {
            toast.success('Group deleted', { id: tId });
            if (view === 'detail') {
              setView('list');
            } else {
              const newPage = (groups.length === 1 && page > 1) ? page - 1 : page;
              if (newPage !== page) setPage(newPage);
              else fetchGroups(page);
            }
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

  // Add contact to the group
  const handleAddMember = async (contact) => {
    const tId = toast.loading(`Adding ${contact.contact_person_name}...`);
    try {
      const res = await fetch('/api/method/sms.sms.group.api.add_contacts_to_group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: selectedGroup.name,
          contacts: JSON.stringify([contact.name]),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Added member successfully!', { id: tId });
        setGroupContacts(prev => [...prev, contact.name]);
        setSelectedGroup(prev => ({ ...prev, contact_count: prev.contact_count + 1 }));
      } else {
        toast.error(getFrappeError(data, 'Failed to add member'), { id: tId });
      }
    } catch (err) {
      toast.error('Network error', { id: tId });
    }
  };

  // Remove single contact from the group
  const handleRemoveMember = (contact) => {
    showConfirm(
      'Remove Member',
      `Are you sure you want to remove "${contact.contact_person_name}" from this group?`,
      async () => {
        const tId = toast.loading(`Removing ${contact.contact_person_name}...`);
        try {
          const res = await fetch('/api/method/sms.sms.group.api.remove_contacts_from_group', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: selectedGroup.name,
              contacts: JSON.stringify([contact.name]),
            }),
          });
          const data = await res.json();
          if (res.ok) {
            toast.success('Removed member successfully!', { id: tId });
            setGroupContacts(prev => prev.filter(c => c !== contact.name));
            setSelectedGroup(prev => ({ ...prev, contact_count: Math.max(0, prev.contact_count - 1) }));
          } else {
            toast.error(getFrappeError(data, 'Failed to remove member'), { id: tId });
          }
        } catch (err) {
          toast.error('Network error', { id: tId });
        }
      }
    );
  };

  // Bulk remove selected contacts from the group
  const handleBulkRemoveMembers = () => {
    if (selectedMembers.length === 0) {
      toast.error('Please select at least one member to remove.');
      return;
    }

    showConfirm(
      'Bulk Remove Members',
      `Are you sure you want to remove all ${selectedMembers.length} selected member(s) from this group?`,
      async () => {
        const tId = toast.loading(`Removing ${selectedMembers.length} members...`);
        try {
          const res = await fetch('/api/method/sms.sms.group.api.remove_contacts_from_group', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: selectedGroup.name,
              contacts: JSON.stringify(selectedMembers),
            }),
          });
          const data = await res.json();
          if (res.ok) {
            toast.success('Selected members removed successfully!', { id: tId });
            setGroupContacts(prev => prev.filter(c => !selectedMembers.includes(c)));
            setSelectedGroup(prev => ({ ...prev, contact_count: Math.max(0, prev.contact_count - selectedMembers.length) }));
            setSelectedMembers([]);
            setIsSelectMode(false);
          } else {
            toast.error(getFrappeError(data, 'Failed to remove members'), { id: tId });
          }
        } catch (err) {
          toast.error('Network error', { id: tId });
        }
      }
    );
  };

  // Toggle selection for a member
  const handleToggleSelectMember = (name) => {
    if (selectedMembers.includes(name)) {
      setSelectedMembers(prev => prev.filter(item => item !== name));
    } else {
      setSelectedMembers(prev => [...prev, name]);
    }
  };

  // Toggle select all visible filtered members on the CURRENT PAGINATED PAGE
  const handleSelectAllVisible = (isChecked, currentPaginatedMembers) => {
    if (isChecked) {
      const visibleNames = currentPaginatedMembers.map(m => m.name);
      // Combine previously selected with newly visible ones
      setSelectedMembers(prev => {
        const next = [...prev];
        visibleNames.forEach(name => {
          if (!next.includes(name)) next.push(name);
        });
        return next;
      });
    } else {
      const visibleNames = currentPaginatedMembers.map(m => m.name);
      setSelectedMembers(prev => prev.filter(name => !visibleNames.includes(name)));
    }
  };

  // Map contact names in groupContacts to their full details
  const getGroupMembersDetails = () => {
    return groupContacts
      .map(contactName => {
        const found = allContacts.find(c => c.name === contactName);
        return found || { name: contactName, contact_person_name: 'Unknown Member', phone_number: '-', contact_email: '-' };
      })
      .filter(member => {
        const query = memberSearch.toLowerCase();
        return (
          member.contact_person_name.toLowerCase().includes(query) ||
          member.phone_number.includes(query) ||
          member.contact_email?.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.contact_person_name.localeCompare(b.contact_person_name));
  };

  // Filter contacts that are NOT already in the group for "Add Member" modal
  const getNonMembers = () => {
    return allContacts
      .filter(contact => !groupContacts.includes(contact.name))
      .filter(contact => {
        const query = addMemberSearch.toLowerCase();
        return (
          contact.contact_person_name.toLowerCase().includes(query) ||
          contact.phone_number.includes(query) ||
          contact.contact_email?.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.contact_person_name.localeCompare(b.contact_person_name));
  };

  // Helper variables for Detail View Pagination
  const filteredMembers = getGroupMembersDetails();
  const memberTotalPages = Math.ceil(filteredMembers.length / memberPageSize) || 1;

  // Auto-correct page bound checks
  useEffect(() => {
    if (memberPage > memberTotalPages) {
      setMemberPage(memberTotalPages);
    }
  }, [filteredMembers.length, memberTotalPages, memberPage]);

  const paginatedMembers = filteredMembers.slice(
    (memberPage - 1) * memberPageSize,
    memberPage * memberPageSize
  );

  const isAllPageSelected = (currentPaginatedMembers) => {
    if (currentPaginatedMembers.length === 0) return false;
    return currentPaginatedMembers.every(m => selectedMembers.includes(m.name));
  };

  return (
    <div className="page-container">
      {/* 1. LIST VIEW */}
      {view === 'list' && (
        <>
          <PageHeader
            title="Groups"
            description="Organize your contacts into targeted groups."
            actions={
              <button className="btn btn-primary" onClick={() => handleOpenModal()} type="button">
                <Plus size={16} /> Create Group
              </button>
            }
          />

          {loading ? (
            <LoadingState message="Loading groups..." />
          ) : groups.length === 0 ? (
            <EmptyState
              icon={FolderHeart}
              title="No Groups Found"
              description="Create groups to easily send bulk SMS campaigns."
              action={
                <button className="btn btn-primary" onClick={() => handleOpenModal()} type="button">
                  <Plus size={16} /> Create Your First Group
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
                        <th>Group Name</th>
                        <th>Group ID</th>
                        <th>Total Members</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groups.map((group) => (
                        <tr key={group.name}>
                          <td>
                            <button
                              type="button"
                              className="table-link"
                              onClick={() => handleOpenDetail(group)}
                            >
                              {group.group_name}
                            </button>
                          </td>
                          <td className="text-muted">{group.group_id}</td>
                          <td>
                            <span className="badge badge-primary">
                              {group.contact_count || 0} members
                            </span>
                          </td>
                          <td className="text-right">
                            <button
                              type="button"
                              className="btn-icon primary"
                              onClick={() => handleOpenDetail(group)}
                              title="View Details & Members"
                            >
                              <Users size={16} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon primary"
                              onClick={() => handleOpenModal(group)}
                              title="Rename Group"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon danger"
                              onClick={() => handleDelete(group.name)}
                              title="Delete Group"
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

              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </>
      )}

      {/* 2. GROUP DETAIL VIEW */}
      {view === 'detail' && selectedGroup && (
        <>
          <button type="button" className="back-link" onClick={() => setView('list')}>
            <ArrowLeft size={16} /> Back to Groups
          </button>

          <PageHeader
            title={
              <span className="flex-between gap-sm" style={{ display: 'inline-flex', alignItems: 'center' }}>
                {selectedGroup.group_name}
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => handleOpenModal(selectedGroup)}
                  title="Rename Group"
                >
                  <Edit2 size={16} />
                </button>
              </span>
            }
            description={
              <span style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <ShieldCheck size={16} style={{ color: 'var(--primary)' }} />
                  {selectedGroup.group_id}
                </span>
                {selectedGroup.creation && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={16} />
                    Created: {new Date(selectedGroup.creation).toLocaleDateString()}
                  </span>
                )}
              </span>
            }
            actions={
              <>
                {groupContacts.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={isSelectMode ? { color: 'var(--danger)', borderColor: 'var(--danger)', background: 'var(--danger-bg)' } : undefined}
                    onClick={() => {
                      setIsSelectMode(!isSelectMode);
                      setSelectedMembers([]);
                    }}
                  >
                    {isSelectMode ? 'Cancel Select' : 'Select Members'}
                  </button>
                )}
                <button type="button" className="btn btn-primary" onClick={() => setIsAddMemberOpen(true)}>
                  <UserPlus size={16} /> Add Member
                </button>
              </>
            }
          />

          {loadingDetail ? (
            <LoadingState message="Loading group details..." />
          ) : (
            <div className="card card-padded">
              {isSelectMode && (
                <div
                  className="flex-between mb-lg"
                  style={{
                    background: 'var(--primary-light)',
                    border: '1px solid var(--primary)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.75rem 1.25rem',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                    {selectedMembers.length} member(s) selected
                  </span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleBulkRemoveMembers}
                    disabled={selectedMembers.length === 0}
                  >
                    Remove Selected
                  </button>
                </div>
              )}

              <div className="flex-between mb-lg" style={{ flexWrap: 'wrap', gap: '1rem' }}>
                <h3 style={{ fontSize: '1.0625rem', fontWeight: 700 }}>
                  Group Members ({selectedGroup.contact_count || 0})
                </h3>
                <SearchInput
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search members..."
                  style={{ maxWidth: '280px', width: '100%' }}
                />
              </div>

              {groupContacts.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No members in this group"
                  description="Get started by adding contacts to this campaign segment."
                  action={
                    <button type="button" className="btn btn-primary" onClick={() => setIsAddMemberOpen(true)}>
                      <UserPlus size={16} /> Add Your First Member
                    </button>
                  }
                />
              ) : filteredMembers.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No matching members"
                  description="No members match your search criteria."
                />
              ) : (
                <>
                  <div className="table-card" style={{ marginBottom: '1rem' }}>
                    <div className="table-wrapper">
                      <table className="data-table">
                        <thead>
                          <tr>
                            {isSelectMode && (
                              <th style={{ width: '48px' }}>
                                <button
                                  type="button"
                                  className="btn-icon primary"
                                  onClick={() => handleSelectAllVisible(!isAllPageSelected(paginatedMembers), paginatedMembers)}
                                >
                                  {isAllPageSelected(paginatedMembers) ? (
                                    <CheckSquare size={18} />
                                  ) : (
                                    <Square size={18} />
                                  )}
                                </button>
                              </th>
                            )}
                            <th>Name</th>
                            <th>Phone</th>
                            <th>Email</th>
                            {!isSelectMode && <th className="text-right">Actions</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedMembers.map((member) => (
                            <tr
                              key={member.name}
                              style={selectedMembers.includes(member.name) ? { background: 'var(--primary-light)' } : undefined}
                            >
                              {isSelectMode && (
                                <td>
                                  <button
                                    type="button"
                                    className="btn-icon primary"
                                    onClick={() => handleToggleSelectMember(member.name)}
                                  >
                                    {selectedMembers.includes(member.name) ? (
                                      <CheckSquare size={18} />
                                    ) : (
                                      <Square size={18} />
                                    )}
                                  </button>
                                </td>
                              )}
                              <td><strong>{member.contact_person_name}</strong></td>
                              <td className="text-muted">{member.phone_number}</td>
                              <td className="text-muted">{member.contact_email || '—'}</td>
                              {!isSelectMode && (
                                <td className="text-right">
                                  <button
                                    type="button"
                                    className="btn-icon danger"
                                    onClick={() => handleRemoveMember(member)}
                                    title="Remove member from group"
                                  >
                                    <UserMinus size={16} />
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <Pagination page={memberPage} totalPages={memberTotalPages} onPageChange={setMemberPage} />
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Rename/Create Group Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingGroup ? 'Rename Group' : 'Create Group'}
      >
        <form onSubmit={handleSaveGroup}>
          <div className="input-group">
            <label>Group Name *</label>
            <input
              type="text"
              className="form-input"
              placeholder="VIP Customers"
              required
              value={formData.group_name}
              onChange={(e) => setFormData({ group_name: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            {editingGroup ? 'Save Changes' : 'Create Group'}
          </button>
        </form>
      </Modal>

      {/* Add Member Modal */}
      <Modal
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
        title="Add Contacts to Group"
        subtitle={
          selectedGroup
            ? `Search and add your active contacts into ${selectedGroup.group_name}.`
            : undefined
        }
        size="md"
      >
        <SearchInput
          value={addMemberSearch}
          onChange={(e) => setAddMemberSearch(e.target.value)}
          placeholder="Search contacts by name or phone..."
          className="mb-lg"
        />

        <div className="select-list" style={{ maxHeight: '320px', marginBottom: '1rem' }}>
          {getNonMembers().length === 0 ? (
            <p style={{ textAlign: 'center', padding: '2rem 0', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              {allContacts.length === 0
                ? 'No contacts found. Please add contacts first.'
                : 'All available contacts are already members of this group!'}
            </p>
          ) : (
            getNonMembers().map((contact) => (
              <div key={contact.name} className="select-item">
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{contact.contact_person_name}</div>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>{contact.phone_number}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleAddMember(contact)}
                >
                  <UserPlus size={14} /> Add
                </button>
              </div>
            ))
          )}
        </div>

        <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setIsAddMemberOpen(false)}>
          Close
        </button>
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

export default Groups;
