import React from 'react';

const LoadingState = ({ message = 'Loading...' }) => (
  <div className="loading-state">
    <div className="spinner" />
    <span>{message}</span>
  </div>
);

export default LoadingState;
