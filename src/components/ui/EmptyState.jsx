import React from 'react';

const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="blank-slate">
    {Icon && (
      <div className="blank-slate-icon">
        <Icon size={24} />
      </div>
    )}
    <h3>{title}</h3>
    {description && <p>{description}</p>}
    {action}
  </div>
);

export default EmptyState;
