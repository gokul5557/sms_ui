import React, { useState, useEffect } from 'react';
import { 
  FolderHeart, Plus, Edit2, Trash2, X, ChevronLeft, ChevronRight, 
  Users, ArrowLeft, UserMinus, UserPlus, Search, Clock, ShieldCheck,
  Check, CheckSquare, Square, ToggleLeft, ToggleRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { getFrappeError } from '../utils/error';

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
    onConfirm: null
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
      }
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
          creation: data.message.creation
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
        body: JSON.stringify(payload)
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
            body: JSON.stringify({ name })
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
          contacts: JSON.stringify([contact.name])
        })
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
              contacts: JSON.stringify([contact.name])
            })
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
              contacts: JSON.stringify(selectedMembers)
            })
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
    <div className="page-container animate-in">
      {/* 1. LIST VIEW */}
      {view === 'list' && (
        <>
          <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h1 className="page-title">Groups</h1>
              <p className="page-description">Organize your contacts into targeted groups.</p>
            </div>
            <button className="btn btn-primary" onClick={() => handleOpenModal()}>
              <Plus size={18} /> Create Group
            </button>
          </header>

          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading groups...</div>
          ) : groups.length === 0 ? (
            <div className="blank-slate">
              <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '50%', marginBottom: '1rem' }}>
                <FolderHeart size={32} color="var(--primary)" />
              </div>
              <h3>No Groups Found</h3>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: '1.5rem' }}>Create groups to easily send bulk SMS campaigns.</p>
              <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                <Plus size={18} /> Create Your First Group
              </button>
            </div>
          ) : (
            <>
              <div className="glass-card" style={{ overflow: 'hidden', marginBottom: '1.5rem' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(0,0,0,0.2)' }}>
                        <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Group Name</th>
                        <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Group ID</th>
                        <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem' }}>Total Members</th>
                        <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.875rem', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groups.map((group) => (
                        <tr key={group.name} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          <td style={{ padding: '1.25rem 1.5rem' }}>
                            <button 
                              onClick={() => handleOpenDetail(group)}
                              style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', fontWeight: 600, cursor: 'pointer', textAlign: 'left', outline: 'none', fontSize: '1rem' }}
                              onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary)'}
                              onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-main)'}
                            >
                              {group.group_name}
                            </button>
                          </td>
                          <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{group.group_id}</td>
                          <td style={{ padding: '1.25rem 1.5rem' }}>
                            <span style={{ background: 'var(--primary-light)', color: 'var(--primary)', padding: '0.25rem 0.75rem', borderRadius: '50px', fontSize: '0.875rem', fontWeight: 600 }}>
                              {group.contact_count || 0} members
                            </span>
                          </td>
                          <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                            <button 
                              onClick={() => handleOpenDetail(group)}
                              title="View Details & Members"
                              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginRight: '1rem', transition: 'color 0.2s' }}
                              onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary)'}
                              onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                            >
                              <Users size={18} />
                            </button>
                            <button 
                              onClick={() => handleOpenModal(group)}
                              title="Rename Group"
                              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginRight: '1rem', transition: 'color 0.2s' }}
                              onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary)'}
                              onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                            >
                              <Edit2 size={18} />
                            </button>
                            <button 
                              onClick={() => handleDelete(group.name)}
                              title="Delete Group"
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

              {/* Pagination */}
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
        </>
      )}

      {/* 2. GROUP DETAIL VIEW */}
      {view === 'detail' && selectedGroup && (
        <div className="animate-in">
          {/* Header & Back Button */}
          <button 
            onClick={() => setView('list')}
            style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              background: 'transparent', 
              border: 'none', 
              color: 'var(--text-muted)', 
              cursor: 'pointer', 
              marginBottom: '1.5rem',
              fontSize: '0.95rem',
              fontWeight: 500,
              transition: 'color 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-main)'}
            onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            <ArrowLeft size={16} /> Back to Groups
          </button>

          <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {selectedGroup.group_name}
                <button 
                  onClick={() => handleOpenModal(selectedGroup)}
                  title="Rename Group"
                  style={{ 
                    background: 'transparent', 
                    border: 'none', 
                    color: 'var(--text-muted)', 
                    cursor: 'pointer', 
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '0.25rem',
                    borderRadius: '0.375rem',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.color = 'var(--primary)';
                    e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.color = 'var(--text-muted)';
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <Edit2 size={16} />
                </button>
              </h1>
              <p className="page-description" style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <ShieldCheck size={16} color="var(--primary)" /> {selectedGroup.group_id}
                </span>
                {selectedGroup.creation && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={16} /> Created: {new Date(selectedGroup.creation).toLocaleDateString()}
                  </span>
                )}
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              {/* Select Members / Cancel Selection button */}
              {groupContacts.length > 0 && (
                <button 
                  className="btn" 
                  style={{ 
                    background: isSelectMode ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255,255,255,0.05)', 
                    color: isSelectMode ? '#ef4444' : 'var(--text-main)',
                    borderColor: isSelectMode ? '#ef4444' : 'var(--border)'
                  }} 
                  onClick={() => {
                    setIsSelectMode(!isSelectMode);
                    setSelectedMembers([]);
                  }}
                >
                  {isSelectMode ? 'Cancel Select' : 'Select Members'}
                </button>
              )}

              
              <button className="btn btn-primary" onClick={() => setIsAddMemberOpen(true)}>
                <UserPlus size={18} /> Add Member
              </button>
            </div>
          </header>

          {loadingDetail ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading group details...</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
              
              {/* Group members list card */}
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                
                {/* Selection Action Bar (shows when in select mode) */}
                {isSelectMode && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center', 
                      background: 'var(--primary-light)', 
                      border: '1px solid rgba(79, 70, 229, 0.3)', 
                      borderRadius: '0.75rem', 
                      padding: '0.75rem 1.25rem', 
                      marginBottom: '1.5rem' 
                    }}
                  >
                    <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem' }}>
                      {selectedMembers.length} member(s) selected
                    </span>
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                      <button 
                        className="btn" 
                        onClick={handleBulkRemoveMembers}
                        disabled={selectedMembers.length === 0}
                        style={{ 
                          padding: '0.375rem 1rem', 
                          fontSize: '0.85rem', 
                          background: '#ef4444', 
                          color: 'white',
                          opacity: selectedMembers.length === 0 ? 0.5 : 1
                        }}
                      >
                        Remove Selected
                      </button>
                    </div>
                  </motion.div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                    Group Members ({selectedGroup.contact_count || 0})
                  </h3>
                  
                  {/* Search inside group members */}
                  <div style={{ position: 'relative', width: '100%', maxWidth: '280px' }}>
                    <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
                    <input 
                      type="text" 
                      placeholder="Search members..." 
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      style={{ 
                        width: '100%', 
                        padding: '0.625rem 1rem 0.625rem 2.5rem', 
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

                {groupContacts.length === 0 ? (
                  <div style={{ padding: '3rem 1.5rem', textAlign: 'center', border: '1px dashed var(--border)', borderRadius: '1rem', background: 'rgba(255,255,255,0.01)' }}>
                    <Users size={32} color="var(--text-muted)" style={{ opacity: 0.5, marginBottom: '1rem' }} />
                    <h4 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>No members in this group</h4>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1rem' }}>Get started by adding contacts to this campaign segment.</p>
                    <button className="btn btn-primary" onClick={() => setIsAddMemberOpen(true)}>
                      <UserPlus size={18} /> Add Your First Member
                    </button>
                  </div>
                ) : filteredMembers.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No members match your search criteria.
                  </div>
                ) : (
                  <>
                    <div style={{ overflowX: 'auto', marginBottom: '1.5rem' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)' }}>
                            {isSelectMode && (
                              <th style={{ padding: '0.75rem 1rem', width: '48px' }}>
                                <button 
                                  onClick={() => handleSelectAllVisible(!isAllPageSelected(paginatedMembers), paginatedMembers)}
                                  style={{ 
                                    background: 'transparent', 
                                    border: 'none', 
                                    color: 'var(--primary)', 
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center' 
                                  }}
                                >
                                  {isAllPageSelected(paginatedMembers) ? (
                                    <CheckSquare size={18} />
                                  ) : (
                                    <Square size={18} color="rgba(255,255,255,0.2)" />
                                  )}
                                </button>
                              </th>
                            )}
                            <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.825rem' }}>Name</th>
                            <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.825rem' }}>Phone</th>
                            <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.825rem' }}>Email</th>
                            {!isSelectMode && (
                              <th style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.825rem', textAlign: 'right' }}>Actions</th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedMembers.map((member) => (
                            <tr key={member.name} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', background: selectedMembers.includes(member.name) ? 'rgba(79, 70, 229, 0.03)' : 'transparent' }}>
                              {isSelectMode && (
                                <td style={{ padding: '1rem' }}>
                                  <button 
                                    onClick={() => handleToggleSelectMember(member.name)}
                                    style={{ 
                                      background: 'transparent', 
                                      border: 'none', 
                                      color: 'var(--primary)', 
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center' 
                                    }}
                                  >
                                    {selectedMembers.includes(member.name) ? (
                                      <CheckSquare size={18} />
                                    ) : (
                                      <Square size={18} color="rgba(255,255,255,0.2)" />
                                    )}
                                  </button>
                                </td>
                              )}
                              <td style={{ padding: '1rem', fontWeight: 600 }}>{member.contact_person_name}</td>
                              <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{member.phone_number}</td>
                              <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{member.contact_email || '-'}</td>
                              {!isSelectMode && (
                                <td style={{ padding: '1rem', textAlign: 'right' }}>
                                  <button 
                                    onClick={() => handleRemoveMember(member)}
                                    title="Remove member from group"
                                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', transition: 'color 0.2s' }}
                                    onMouseOver={(e) => e.currentTarget.style.color = '#ef4444'}
                                    onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                                  >
                                    <UserMinus size={18} />
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Member List Pagination Footer */}
                    {memberTotalPages > 1 && (
                      <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderRadius: '1rem', background: 'rgba(0,0,0,0.1)' }}>
                        <button 
                          onClick={() => setMemberPage(p => Math.max(1, p - 1))} 
                          disabled={memberPage === 1}
                          className="btn" 
                          style={{ 
                            background: memberPage === 1 ? 'transparent' : 'var(--primary-light)', 
                            color: memberPage === 1 ? 'var(--text-muted)' : 'var(--primary)',
                            opacity: memberPage === 1 ? 0.5 : 1,
                            padding: '0.5rem 1rem'
                          }}
                        >
                          <ChevronLeft size={18} /> Previous
                        </button>
                        
                        <span style={{ color: 'var(--text-main)', fontSize: '0.875rem', fontWeight: 600 }}>
                          Page <span style={{ color: 'var(--primary)' }}>{memberPage}</span> of {memberTotalPages}
                        </span>
                        
                        <button 
                          onClick={() => setMemberPage(p => Math.min(memberTotalPages, p + 1))} 
                          disabled={memberPage === memberTotalPages}
                          className="btn" 
                          style={{ 
                            background: memberPage === memberTotalPages ? 'transparent' : 'var(--primary-light)', 
                            color: memberPage === memberTotalPages ? 'var(--text-muted)' : 'var(--primary)',
                            opacity: memberPage === memberTotalPages ? 0.5 : 1,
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
            </div>
          )}
        </div>
      )}

      {/* Rename/Create Group Modal */}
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
                {editingGroup ? 'Rename Group' : 'Create Group'}
              </h2>

              <form onSubmit={handleSaveGroup}>
                <div className="input-group">
                  <label>Group Name *</label>
                  <input 
                    type="text" 
                    placeholder="VIP Customers" 
                    required 
                    value={formData.group_name}
                    onChange={(e) => setFormData({ group_name: e.target.value })}
                    style={{ paddingLeft: '1rem' }}
                  />
                </div>
                
                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
                  {editingGroup ? 'Save Changes' : 'Create Group'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Member Modal */}
      <AnimatePresence>
        {isAddMemberOpen && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
              onClick={() => setIsAddMemberOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-card"
              style={{ 
                position: 'relative', 
                width: '100%', 
                maxWidth: '480px', 
                height: '520px', 
                padding: '2rem', 
                zIndex: 51, 
                background: 'rgba(24, 24, 27, 0.98)',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <button 
                onClick={() => setIsAddMemberOpen(false)}
                style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
              
              <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                Add Contacts to Group
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                Search and add your active contacts into <strong style={{ color: 'var(--text-main)' }}>{selectedGroup?.group_name}</strong>.
              </p>

              {/* Modal Search bar */}
              <div style={{ position: 'relative', width: '100%', marginBottom: '1.25rem' }}>
                <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input 
                  type="text" 
                  placeholder="Search contacts by name or phone..." 
                  value={addMemberSearch}
                  onChange={(e) => setAddMemberSearch(e.target.value)}
                  style={{ 
                    width: '100%', 
                    padding: '0.625rem 1rem 0.625rem 2.5rem', 
                    background: 'rgba(0,0,0,0.2)', 
                    border: '1px solid var(--border)', 
                    borderRadius: '0.75rem', 
                    color: 'white',
                    fontSize: '0.875rem',
                    outline: 'none'
                  }}
                />
              </div>

              {/* Scrollable list */}
              <div style={{ overflowY: 'auto', flex: 1, paddingRight: '0.25rem' }}>
                {getNonMembers().length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {allContacts.length === 0 
                      ? 'No contacts found. Please add contacts first.' 
                      : 'All available contacts are already members of this group!'}
                  </div>
                ) : (
                  getNonMembers().map((contact) => (
                    <div 
                      key={contact.name}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        padding: '0.75rem 1rem', 
                        background: 'rgba(255, 255, 255, 0.01)', 
                        border: '1px solid rgba(255, 255, 255, 0.04)', 
                        borderRadius: '0.75rem', 
                        marginBottom: '0.5rem',
                        transition: 'border 0.2s'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.95rem' }}>
                          {contact.contact_person_name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {contact.phone_number}
                        </div>
                      </div>
                      
                      <button 
                        onClick={() => handleAddMember(contact)}
                        className="btn" 
                        style={{ 
                          padding: '0.375rem 0.75rem', 
                          fontSize: '0.825rem', 
                          background: 'var(--primary)', 
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        <UserPlus size={14} /> Add
                      </button>
                    </div>
                  ))
                )}
              </div>

              <button className="btn" onClick={() => setIsAddMemberOpen(false)} style={{ width: '100%', marginTop: '1.5rem', background: 'rgba(255,255,255,0.05)', color: 'var(--text-main)' }}>
                Close
              </button>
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

export default Groups;
