import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, LogOut, LayoutDashboard, User } from 'lucide-react';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();

  const getDashboardLink = () => {
    if (user?.role === 'department_staff') return '/department/dashboard';
    return '/dashboard';
  };

  const isActive = (path) => location.pathname.startsWith(path);

  return (
    <nav className="glass sticky top-0 z-50 border-b border-slate-800/50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 transition-transform hover:scale-105">
              <ShieldAlert className="h-8 w-8 text-primary-500" />
              <span className="bg-gradient-to-r from-primary-400 to-emerald-400 bg-clip-text text-xl font-bold text-transparent">
                Civic-Eye
              </span>
            </Link>
            
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
              <a href="#home" className="hover:text-primary-400 transition-colors">Home</a>
              <a href="#features" className="hover:text-primary-400 transition-colors">Features</a>
              <a href="#about" className="hover:text-primary-400 transition-colors">About</a>
              <a href="#contact" className="hover:text-primary-400 transition-colors">Contact</a>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {!isAuthenticated ? (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Citizen Login
                </Link>
                <Link to="/department-login" className="btn btn-secondary btn-sm border-blue-500/50 text-blue-400 hover:bg-blue-500/10">
                  Department Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Register
                </Link>
              </>
            ) : (
              <>
                <Link 
                  to={getDashboardLink()} 
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive(getDashboardLink()) 
                      ? 'bg-slate-800 text-primary-400' 
                      : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline">Dashboard</span>
                </Link>
                
                <div className="h-6 w-px bg-slate-800 mx-2"></div>

                <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-primary-400">
                    <User className="h-4 w-4" />
                  </div>
                  <span className="hidden sm:inline">{user?.full_name}</span>
                </div>

                <button 
                  onClick={logout}
                  className="ml-2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
