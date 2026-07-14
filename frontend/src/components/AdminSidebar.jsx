import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Map, 
  List, 
  Users, 
  Settings,
  LogOut,
  ShieldAlert,
  UserCircle
} from 'lucide-react';

const AdminSidebar = ({ sidebarOpen, setSidebarOpen }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return null;

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const links = [
    { name: 'Overview Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Manage Complaints', path: '/admin/complaints', icon: List },
    { name: 'User Management', path: '/admin/users', icon: Users },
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
        <Link to="/admin/dashboard" className="flex items-center gap-3 transition-transform hover:scale-105">
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
            <ShieldAlert className="h-6 w-6 text-white" />
          </div>
          <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-2xl font-black tracking-tight text-transparent">
            Admin<span className="text-indigo-400">Panel</span>
          </span>
        </Link>
      </div>

      <div className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 px-2">Administration</div>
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
                  ? 'bg-indigo-500/10 text-indigo-400 font-semibold shadow-inner border border-indigo-500/20' 
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'text-indigo-400' : 'text-slate-500'}`} />
              {link.name}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-800/50">
        <div className="glass-panel p-4 mb-4 text-sm text-center">
          <div className="w-10 h-10 mx-auto bg-slate-800 rounded-full flex items-center justify-center mb-2">
            <UserCircle className="w-6 h-6 text-indigo-400" />
          </div>
          <p className="font-semibold text-slate-200 line-clamp-1">{user?.full_name || 'Administrator'}</p>
          <p className="text-xs text-indigo-400 font-medium capitalize">System Admin</p>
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

export default AdminSidebar;
