import React from 'react';
import Modal from './Modal';

const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel, confirmLabel = 'Confirm' }) => (
  <Modal isOpen={isOpen} onClose={onCancel} title={title}>
    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5 }}>{message}</p>
    <div className="modal-actions">
      <button className="btn btn-secondary" onClick={onCancel} type="button">Cancel</button>
      <button className="btn btn-danger" onClick={onConfirm} type="button">{confirmLabel}</button>
    </div>
  </Modal>
);

export default ConfirmModal;
