import React from 'react';
import { Clock, CheckCircle2, AlertTriangle, AlertCircle, PlayCircle, XCircle } from 'lucide-react';

const StatusBadge = ({ status }) => {
  const config = {
    submitted: { color: 'badge-gray', icon: Clock, label: 'Submitted' },
    verified: { color: 'badge-blue', icon: CheckCircle2, label: 'AI Verified' },
    assigned: { color: 'badge-yellow', icon: AlertTriangle, label: 'Assigned' },
    in_progress: { color: 'badge-yellow', icon: PlayCircle, label: 'In Progress' },
    resolved: { color: 'badge-green', icon: CheckCircle2, label: 'Resolved' },
    rejected: { color: 'badge-red', icon: XCircle, label: 'Rejected' },
    unknown: { color: 'badge-gray', icon: AlertCircle, label: 'Unknown' },
  };

  const current = config[status] || config.unknown;
  const Icon = current.icon;

  return (
    <span className={`badge ${current.color}`}>
      <Icon className="h-3.5 w-3.5" />
      {current.label}
    </span>
  );
};

export default StatusBadge;
