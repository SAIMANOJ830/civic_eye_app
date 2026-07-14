import React from 'react';
import { User, Mail, Shield, Building, Phone } from 'lucide-react';

const ProfileCard = ({ user }) => {
  if (!user) return null;

  return (
    <div className="glass-card p-8 flex flex-col items-center sm:items-start sm:flex-row gap-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 rounded-full blur-3xl -z-10"></div>
      
      <div className="w-24 h-24 rounded-full bg-slate-800 border-2 border-primary-500/30 flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary-500/20">
        <User className="w-12 h-12 text-primary-400" />
      </div>

      <div className="flex-1 space-y-4 text-center sm:text-left z-10">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight">{user.full_name}</h2>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-2">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary-400 bg-primary-500/10 border border-primary-500/20 px-3 py-1 rounded-lg">
              <Shield className="w-3.5 h-3.5" /> {user.role.replace('_', ' ')}
            </span>
            {user.department && (
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-400 bg-purple-500/10 border border-purple-500/20 px-3 py-1 rounded-lg">
                <Building className="w-3.5 h-3.5" /> {user.department.name}
              </span>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div className="flex items-center justify-center sm:justify-start gap-3 text-slate-300 bg-slate-900/50 p-3 rounded-xl border border-slate-700/50">
            <Mail className="w-4 h-4 text-slate-500" />
            <span className="text-sm font-medium">{user.email}</span>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3 text-slate-300 bg-slate-900/50 p-3 rounded-xl border border-slate-700/50">
            <Phone className="w-4 h-4 text-slate-500" />
            <span className="text-sm font-medium">{user.phone || 'Not provided'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileCard;
