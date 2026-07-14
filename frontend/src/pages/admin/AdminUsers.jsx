import React, { useEffect, useState } from 'react';
import { adminAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Search, Users, AlertTriangle, Shield, User as UserIcon, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [inviteForm, setInviteForm] = useState({
    email: '', password: '', full_name: '', department_id: '', phone: ''
  });

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminAPI.getUsers();
      setUsers(res.data);
    } catch (err) {
      console.error('Failed to load users', err);
      setError('Unable to load user database.');
      toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const res = await adminAPI.getDepartments();
      setDepartments(res.data);
    } catch (err) {
      console.error('Failed to load departments', err);
    }
  };

  const handleToggleStatus = async (user) => {
    const action = user.is_active ? 'suspend' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} this account?`)) {
      return;
    }
    
    try {
      await adminAPI.toggleUserStatus(user.id);
      toast.success(`Account ${action}d successfully`);
      fetchUsers();
    } catch (error) {
      toast.error('Failed to toggle status');
    }
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.createStaff(inviteForm);
      toast.success('Department staff created successfully');
      setShowInviteModal(false);
      setInviteForm({ email: '', password: '', full_name: '', department_id: '', phone: '' });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create staff');
    }
  };

  const filteredUsers = users.filter(u => {
    let matchesSearch = true;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      matchesSearch = 
        (u.full_name && u.full_name.toLowerCase().includes(term)) ||
        (u.email && u.email.toLowerCase().includes(term));
    }
    
    let matchesRole = true;
    if (roleFilter) {
      if (roleFilter === 'citizen' || roleFilter === 'admin') {
        matchesRole = u.role === roleFilter;
      } else {
        // It's a department ID
        matchesRole = u.role === 'department_staff' && u.department_id === roleFilter;
      }
    }
    
    let matchesStatus = true;
    if (statusFilter) {
      matchesStatus = statusFilter === 'active' ? u.is_active : !u.is_active;
    }
    
    return matchesSearch && matchesRole && matchesStatus;
  });

  const activeCount = users.filter(u => u.is_active).length;
  const suspendedCount = users.filter(u => !u.is_active).length;
  const citizenCount = users.filter(u => u.role === 'citizen').length;
  const adminCount = users.filter(u => u.role === 'admin').length;
  const getDeptStaffCount = (id) => users.filter(u => u.role === 'department_staff' && u.department_id === id).length;

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-purple-500/10 text-purple-400 flex items-center gap-1 w-fit"><Shield className="w-3 h-3"/> Admin</span>;
      case 'department_staff':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-indigo-500/10 text-indigo-400 flex items-center gap-1 w-fit"><Building2 className="w-3 h-3"/> Staff</span>;
      case 'citizen':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-emerald-500/10 text-emerald-400 flex items-center gap-1 w-fit"><UserIcon className="w-3 h-3"/> Citizen</span>;
      default:
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-slate-500/10 text-slate-400 w-fit">{role}</span>;
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Users className="text-indigo-400 w-8 h-8" />
            User Management
          </h1>
          <p className="text-slate-400 mt-1 text-sm">View and manage citizens, department staff, and administrators.</p>
        </div>
        <button 
          onClick={() => setShowInviteModal(true)}
          className="btn btn-primary"
        >
          + Invite Staff
        </button>
      </div>

      <div className="glass-panel p-4 mb-6 flex flex-col md:flex-row gap-4 items-center border border-slate-800/50">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by name or email..." 
            className="input pl-10 w-full bg-slate-900/50"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <select 
          className="input w-full md:w-64 bg-slate-900/50" 
          value={roleFilter} 
          onChange={e => setRoleFilter(e.target.value)}
        >
          <option value="">All Users ({users.length})</option>
          <option value="citizen">Citizens ({citizenCount})</option>
          <option value="admin">Administrators ({adminCount})</option>
          <optgroup label="Departments">
            {departments.map(d => (
              <option key={d.id} value={d.id}>
                {d.name} ({getDeptStaffCount(d.id)})
              </option>
            ))}
          </optgroup>
        </select>
        <select 
          className="input w-full md:w-64 bg-slate-900/50" 
          value={statusFilter} 
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="active">Active Users ({activeCount})</option>
          <option value="suspended">Suspended Users ({suspendedCount})</option>
        </select>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center"><LoadingSpinner /></div>
      ) : error ? (
        <div className="glass-panel p-8 text-center border border-rose-500/20">
          <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto mb-3" />
          <p className="text-slate-300">{error}</p>
          <button onClick={fetchUsers} className="mt-4 btn btn-primary">Retry</button>
        </div>
      ) : (
        <div className="glass-panel border border-slate-800/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800 uppercase text-xs tracking-wider">
                <tr>
                  <th className="p-4 font-semibold">User</th>
                  <th className="p-4 font-semibold">Contact</th>
                  <th className="p-4 font-semibold">Role</th>
                  <th className="p-4 font-semibold">Status</th>
                  <th className="p-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredUsers.map(u => (
                  <tr key={u.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 font-bold">
                          {u.full_name?.charAt(0).toUpperCase() || '?'}
                        </div>
                        <span className="font-semibold text-slate-200">{u.full_name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-slate-400 flex flex-col gap-1">
                      <span>{u.email}</span>
                      {u.phone && <span className="text-xs">{u.phone}</span>}
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1">
                        {getRoleBadge(u.role)}
                        {u.department_name && <span className="text-xs text-slate-500">{u.department_name}</span>}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase ${u.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                        {u.is_active ? '🟢 Active' : '🔴 Suspended'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {u.role !== 'admin' && (
                        <button 
                          onClick={() => handleToggleStatus(u)}
                          className={`btn px-3 py-1.5 text-xs ${u.is_active ? 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'}`}
                        >
                          {u.is_active ? 'Suspend Account' : 'Activate Account'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan="4" className="p-8 text-center text-slate-500">
                      No users found matching your criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl w-full max-w-md overflow-hidden slide-up">
            <div className="border-b border-slate-800 p-4 flex justify-between items-center bg-slate-900/90">
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-400" />
                Invite Department Staff
              </h2>
              <button onClick={() => setShowInviteModal(false)} className="text-slate-400 hover:text-white transition-colors">✕</button>
            </div>
            <form onSubmit={handleInviteSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Full Name</label>
                <input required type="text" className="input w-full" value={inviteForm.full_name} onChange={e => setInviteForm({...inviteForm, full_name: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Email</label>
                <input required type="email" className="input w-full" value={inviteForm.email} onChange={e => setInviteForm({...inviteForm, email: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Temporary Password</label>
                <input required type="text" className="input w-full" value={inviteForm.password} onChange={e => setInviteForm({...inviteForm, password: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Assign Department</label>
                <select required className="input w-full" value={inviteForm.department_id} onChange={e => setInviteForm({...inviteForm, department_id: e.target.value})}>
                  <option value="">Select a department...</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Phone Number (Optional)</label>
                <input type="tel" className="input w-full" value={inviteForm.phone} onChange={e => setInviteForm({...inviteForm, phone: e.target.value})} />
              </div>
              <div className="pt-4 flex gap-3">
                <button type="submit" className="btn btn-primary flex-1">Create Account</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
