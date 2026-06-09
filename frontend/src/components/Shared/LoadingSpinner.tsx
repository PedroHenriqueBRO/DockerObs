import React from 'react';
import { Loader2 } from 'lucide-react';
import './LoadingSpinner.css';

interface LoadingSpinnerProps {
  message?: string;
  size?: number;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ message = 'Carregando...', size = 18 }) => {
  return (
    <div className="loading-spinner">
      <Loader2 size={size} className="spinner-icon" />
      <span>{message}</span>
    </div>
  );
};

export default LoadingSpinner;
