import React from 'react';
import { CheckCircle, Info, AlertTriangle, Circle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const NotificationCard = ({ notification, onMarkRead }) => {
  const getIcon = (type) => {
    switch (type) {
      case 'success': return <CheckCircle className="w-5 h-5 text-emerald-400" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-amber-400" />;
      case 'error': return <AlertTriangle className="w-5 h-5 text-rose-400" />;
      default: return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  const getBgClass = (type) => {
    switch (type) {
      case 'success': return 'bg-emerald-500/10 border-emerald-500/20';
      case 'warning': return 'bg-amber-500/10 border-amber-500/20';
      case 'error': return 'bg-rose-500/10 border-rose-500/20';
      default: return 'bg-blue-500/10 border-blue-500/20';
    }
  };

  return (
    <div className={`p-4 rounded-xl border flex items-start gap-4 transition-colors ${notification.is_read ? 'bg-slate-900/50 border-slate-800/50' : 'bg-slate-800/80 border-slate-700 shadow-lg'}`}>
      <div className={`p-2 rounded-full flex-shrink-0 ${getBgClass(notification.type)}`}>
        {getIcon(notification.type)}
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between gap-4">
          <h4 className={`font-semibold ${notification.is_read ? 'text-slate-300' : 'text-white'}`}>{notification.title}</h4>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
          </span>
        </div>
        <p className={`mt-1 text-sm ${notification.is_read ? 'text-slate-500' : 'text-slate-300'}`}>
          {notification.message}
        </p>
      </div>
      {!notification.is_read && onMarkRead && (
        <button 
          onClick={() => onMarkRead(notification.id)}
          className="p-1 text-slate-500 hover:text-primary-400 transition-colors tooltip-trigger relative group"
        >
          <Circle className="w-4 h-4 fill-primary-500 text-primary-500" />
          <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-xs px-2 py-1 rounded border border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Mark as read</span>
        </button>
      )}
    </div>
  );
};

export default NotificationCard;
