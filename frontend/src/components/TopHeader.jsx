import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useLocation, Link } from 'react-router-dom';
import { ShieldAlert, Menu, User } from 'lucide-react';

const TopHeader = ({ setSidebarOpen }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  // Very basic title mapping based on route
  const getPageTitle = () => {
    if (location.pathname.includes('/dashboard')) return 'Dashboard';
    if (location.pathname.includes('/submit')) return 'Report Hazard';
    if (location.pathname.includes('/department/dashboard')) return 'City Overview';
    if (location.pathname.includes('/department/complaints')) return 'Taskboard';
    if (location.pathname.includes('/profile')) return 'Profile';
    if (location.pathname.includes('/track')) return 'Complaint Details';
    return 'Civic-Eye';
  };

  return (
    <header className="glass sticky top-0 z-40 border-b border-slate-800/50 h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8">
      {/* Mobile Brand / Menu Toggle (Mocked menu toggle for now) */}
      <div className="flex items-center md:hidden">
        <button 
          onClick={() => setSidebarOpen(true)}
          className="text-slate-400 hover:text-white mr-4 transition-colors"
          aria-label="Open sidebar menu"
        >
          <Menu className="w-6 h-6" />
        </button>
        <Link to="/" className="flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-primary-500" />
          <span className="text-lg font-bold text-white">Civic<span className="text-primary-400">Eye</span></span>
        </Link>
      </div>

      {/* Desktop Title */}
      <div className="hidden md:block">
        <h2 className="text-lg font-bold text-white tracking-tight">{getPageTitle()}</h2>
      </div>

      {/* Right Side Actions */}
      <div className="flex items-center gap-4">
        {!isAuthenticated && (
          <div className="flex items-center gap-3">
             <Link to="/login" className="text-sm font-semibold text-slate-300 hover:text-white transition-colors">Log In</Link>
             <Link to="/register" className="btn btn-primary btn-sm shadow-primary-500/20">Sign Up</Link>
          </div>
        )}
        {isAuthenticated && (
          <div className="flex items-center gap-5">
            {/* Notification Bell */}
            <button className="relative text-slate-400 hover:text-white transition-colors">
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500 border-2 border-slate-900"></span>
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
            </button>

            <div className="h-6 w-px bg-slate-700/50"></div>

            <Link to="/profile" className="flex items-center gap-3 glass-panel px-3 py-1.5 rounded-full border border-slate-700/50 hover:bg-slate-800/50 transition-colors cursor-pointer group">
              <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center border border-primary-500/30 group-hover:bg-primary-500/30 transition-colors">
                <User className="w-4 h-4 text-primary-400" />
              </div>
              <span className="text-sm font-bold text-slate-200 hidden sm:block pr-2">{user?.full_name?.split(' ')[0]}</span>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default TopHeader;
