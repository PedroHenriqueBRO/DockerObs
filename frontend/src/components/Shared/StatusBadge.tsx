import React from 'react';
import { statusClass } from '../../utils/formatters';
import './StatusBadge.css';

interface StatusBadgeProps {
  status: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const cls = statusClass(status);
  return <span className={`status-badge ${cls}`}>{status || '-'}</span>;
};

export default StatusBadge;
