import React from 'react';
import './LoadingSpinner.css';

const LoadingSpinner = ({ small = false }) => {
  return (
    <div className={`spinner ${small ? 'small' : ''}`}>
      <div className="spinner-inner"></div>
    </div>
  );
};

export default LoadingSpinner;