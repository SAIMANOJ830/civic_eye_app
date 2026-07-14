import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building, Loader2, Mail, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

const DepartmentLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const user = await login(email, password);
      if (user.role === 'admin') {
        toast.success('Admin authenticated successfully!');
        const from = location.state?.from?.pathname;
        navigate(from || '/admin/dashboard', { replace: true });
        return;
      }
      if (user.role !== 'department_staff') {
        logout();
        toast.error('Access Denied. This portal is restricted to Department Officers.');
        return;
      }
      toast.success('Secure session established.');
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate('/department/dashboard', { replace: true });
      }
    } catch (error) {
      let errorMsg = 'Invalid credentials';
      const detail = error.response?.data?.detail;
      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail)) {
        errorMsg = detail[0]?.msg || errorMsg;
      }
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-slate-950">
      <div className="glass-card w-full max-w-md animate-slide-up p-8 border-t-4 border-t-blue-500">
        <div className="mb-8 text-center">
          <Building className="mx-auto h-14 w-14 text-blue-500" />
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white">Department Portal</h2>
          <p className="mt-2 text-sm text-slate-400">
            Authorized Personnel Only
          </p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          <div>
            <label className="input-label" htmlFor="email">Official Email</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Mail className="h-5 w-5 text-slate-500" />
              </div>
              <input
                id="email"
                type="email"
                required
                className="input pl-10 focus:ring-blue-500 focus:border-blue-500"
                placeholder="officer@gov.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="input-label" htmlFor="password">Secure Password</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Lock className="h-5 w-5 text-slate-500" />
              </div>
              <input
                id="password"
                type="password"
                required
                className="input pl-10 focus:ring-blue-500 focus:border-blue-500"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input id="remember-me" name="remember-me" type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-blue-500 focus:ring-blue-500" />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-slate-300">
                Remember me
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn w-full bg-blue-600 hover:bg-blue-700 text-white border-0"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Authenticate'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default DepartmentLoginPage;
