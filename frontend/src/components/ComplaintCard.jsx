import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { MapPin, Calendar } from 'lucide-react';
import { format } from 'date-fns';

const ComplaintCard = ({ complaint, linkPrefix = '/track' }) => {
  return (
    <Link 
      to={`${linkPrefix}/${complaint.id}`}
      className="glass-card group flex flex-col overflow-hidden transition-transform hover:-translate-y-1"
    >
      <div className="relative h-48 w-full bg-slate-800">
        <img 
          src={complaint.image_url?.startsWith('http') ? complaint.image_url : `${complaint.image_url}`} 
          alt={complaint.title}
          className="h-full w-full object-cover transition-opacity group-hover:opacity-90"
        />
        <div className="absolute top-3 right-3">
          <StatusBadge status={complaint.status} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-semibold text-white line-clamp-1">{complaint.title}</h3>
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
          <MapPin className="h-3.5 w-3.5" />
          <span className="line-clamp-1">{complaint.address || `${complaint.latitude?.toFixed(4)}, ${complaint.longitude?.toFixed(4)}`}</span>
        </div>
        <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
          <Calendar className="h-3.5 w-3.5" />
          <span>{format(new Date(complaint.created_at), 'MMM d, yyyy')}</span>
        </div>
      </div>
    </Link>
  );
};

export default ComplaintCard;
