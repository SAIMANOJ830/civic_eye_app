import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  List, 
  Clock, 
  CheckCircle,
  LogOut, 
  ShieldAlert,
  Users,
  User
} from 'lucide-react';

const DepartmentSidebar = ({ sidebarOpen, setSidebarOpen }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return null;

  const isActive = (path) => {
    if (path.includes('?')) {
      return location.pathname + location.search === path;
    }
    // If we are exactly on the path, or inside it (but not matching the query string versions)
    if (path === '/department/dashboard') {
      return location.pathname === '/department/dashboard';
    }
    return location.pathname === path && location.search === '';
  };

  const links = [
    { name: 'Dashboard', path: '/department/dashboard', icon: LayoutDashboard },
    { name: 'Assigned Complaints', path: '/department/complaints?status=assigned', icon: List },
    { name: 'In Progress Complaints', path: '/department/complaints?status=in_progress', icon: Clock },
    { name: 'Resolved Complaints', path: '/department/complaints?status=resolved', icon: CheckCircle },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 md:hidden transition-opacity" 
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      <aside className={`fixed inset-y-0 left-0 z-50 flex flex-col w-64 bg-slate-900 border-r border-slate-800/50 h-screen transition-transform duration-300 transform md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="p-6">
        <Link to="/department/dashboard" className="flex items-center gap-3 transition-transform hover:scale-105">
          <div className="bg-gradient-to-br from-primary-500 to-emerald-500 p-2 rounded-xl shadow-lg shadow-primary-500/20">
            <ShieldAlert className="h-6 w-6 text-white" />
          </div>
          <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-2xl font-black tracking-tight text-transparent">
            Civic<span className="text-primary-400">Eye</span>
          </span>
        </Link>
      </div>

      <div className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 px-2">Department Menu</div>
        {links.map((link) => {
          const Icon = link.icon;
          const active = isActive(link.path);
          return (
            <Link
              key={link.name}
              to={link.path}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 ${
                active 
                  ? 'bg-primary-500/10 text-primary-400 font-semibold shadow-inner border border-primary-500/20' 
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'text-primary-400' : 'text-slate-500'}`} />
              {link.name}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-800/50">
        <div className="glass-panel p-4 mb-4 text-sm text-center">
          <div className="w-10 h-10 mx-auto bg-slate-800 rounded-full flex items-center justify-center mb-2">
            <Users className="w-5 h-5 text-slate-400" />
          </div>
          <p className="font-semibold text-slate-200 line-clamp-1">{user?.full_name || 'Department User'}</p>
          <p className="text-xs text-slate-500 capitalize">{user?.role?.replace('_', ' ') || 'Department'}</p>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 rounded-xl transition-colors border border-rose-500/20"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>
      </aside>
    </>
  );
};

export default DepartmentSidebar;
