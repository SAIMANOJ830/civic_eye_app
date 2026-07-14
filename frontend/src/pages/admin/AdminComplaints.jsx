import React, { useEffect, useState } from 'react';
import { departmentsAPI } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { format } from 'date-fns';
import { Search, Filter, AlertTriangle, CheckSquare, Download, CheckCircle2, Play, Check, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useLocation } from 'react-router-dom';

const AdminComplaints = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', severity: '', hazard_type: '', search: '', department: '' });
  const [error, setError] = useState(null);
  
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [overrideForm, setOverrideForm] = useState({ department_id: '', severity: '', status: '', notes: '' });

  const location = useLocation();

  useEffect(() => {
    fetchComplaints();
  }, []); // Remove filters from dependencies to avoid backend refetch on filter change

  useEffect(() => {
    if (complaints.length > 0) {
      const searchParams = new URLSearchParams(location.search);
      const queryId = searchParams.get('id');
      if (queryId) {
        const target = complaints.find(c => c.id === queryId);
        if (target && !selectedComplaint) {
          handleOpenDrawer(target);
        }
      }
    }
  }, [location.search, complaints]);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const { adminAPI } = await import('../../services/api');
        const res = await adminAPI.getDepartments();
        setDepartments(res.data);
      } catch (e) {
        console.error('Failed to load departments', e);
      }
    };
    fetchDepartments();
  }, []);

  const fetchComplaints = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: 1, per_page: 1000 }; // Fetch a large batch to enable client-side filtering
      
      const res = await departmentsAPI.listComplaints({ params });
      setComplaints(res.data.complaints);
      setSelectedIds([]);
    } catch (err) {
      console.error('Failed to load complaints', err);
      setError('Unable to load complaints.');
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await departmentsAPI.updateStatus(id, { status, notes: `Admin override status to ${status}` });
      toast.success('Status updated globally');
      fetchComplaints();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleOpenDrawer = (complaint) => {
    setSelectedComplaint(complaint);
    setOverrideForm({
      department_id: complaint.department_id || '',
      severity: complaint.severity || '',
      status: complaint.status || '',
      notes: ''
    });
  };

  const handleOverrideSubmit = async (e) => {
    e.preventDefault();
    try {
      const { adminAPI } = await import('../../services/api');
      await adminAPI.updateComplaint(selectedComplaint.id, overrideForm);
      toast.success('Complaint successfully overridden');
      setSelectedComplaint(null);
      fetchComplaints();
    } catch (error) {
      toast.error('Failed to override complaint');
    }
  };

  const exportReport = () => {
    if (complaints.length === 0) return toast.error('No data to export');
    
    const headers = ['Complaint ID', 'Hazard Type', 'AI Confidence', 'Severity', 'Status', 'Date'];
    const csvData = complaints.map(c => [
      c.id.substring(0,8),
      c.hazard_type || 'Unknown',
      c.ai_confidence ? `${(c.ai_confidence * 100).toFixed(0)}%` : 'N/A',
      c.severity || 'Unknown',
      c.status,
      format(new Date(c.created_at), 'yyyy-MM-dd HH:mm')
    ].join(','));
    
    const blob = new Blob([headers.join(',') + '\n' + csvData.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `global_complaints_report_${format(new Date(), 'yyyyMMdd')}.csv`;
    a.click();
    toast.success('Global report exported successfully');
  };

  const filteredComplaints = complaints.filter(c => {
    let matchesSearch = true;
    if (filters.search) {
      const term = filters.search.toLowerCase();
      matchesSearch = (
        (c.id && c.id.toLowerCase().includes(term)) ||
        (c.hazard_type && c.hazard_type.toLowerCase().includes(term)) ||
        (c.title && c.title.toLowerCase().includes(term))
      );
    }
    
    const matchesStatus = !filters.status || c.status === filters.status;
    const matchesSeverity = !filters.severity || c.severity === filters.severity;
    const matchesDept = !filters.department || c.department_id === filters.department;
    
    return matchesSearch && matchesStatus && matchesSeverity && matchesDept;
  });

  const getStatusCount = (status) => complaints.filter(c => c.status === status).length;
  const getSeverityCount = (sev) => complaints.filter(c => c.severity === sev).length;
  const getDeptCount = (id) => complaints.filter(c => c.department_id === id).length;

  const currentStats = {
    total: filteredComplaints.length,
    pending: filteredComplaints.filter(c => c.status === 'pending').length,
    inProgress: filteredComplaints.filter(c => c.status === 'in_progress').length,
    resolved: filteredComplaints.filter(c => c.status === 'resolved').length,
    rejected: filteredComplaints.filter(c => c.status === 'rejected').length
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <ShieldAlert className="text-indigo-400 w-8 h-8" />
            Global Taskboard
          </h1>
          <p className="text-slate-400 mt-1 text-sm">Monitor and manage all active complaints across the city.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={exportReport} className="btn bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium">
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Dashboard Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="glass-panel p-4 text-center border-slate-800">
          <div className="text-2xl font-black text-white">{currentStats.total}</div>
          <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Total</div>
        </div>
        <div className="glass-panel p-4 text-center border-slate-800">
          <div className="text-2xl font-black text-amber-400">{currentStats.pending}</div>
          <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Pending</div>
        </div>
        <div className="glass-panel p-4 text-center border-slate-800">
          <div className="text-2xl font-black text-blue-400">{currentStats.inProgress}</div>
          <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">In Progress</div>
        </div>
        <div className="glass-panel p-4 text-center border-slate-800">
          <div className="text-2xl font-black text-emerald-400">{currentStats.resolved}</div>
          <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Resolved</div>
        </div>
        <div className="glass-panel p-4 text-center border-slate-800">
          <div className="text-2xl font-black text-rose-400">{currentStats.rejected}</div>
          <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Rejected</div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 mb-6 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search global complaints..." 
            className="input pl-10 w-full"
            value={filters.search}
            onChange={e => setFilters({...filters, search: e.target.value})}
          />
        </div>
        
        <div className="flex gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 hide-scrollbar">
          <select className="input min-w-[150px] text-sm" value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})}>
            <option value="">All Statuses ({complaints.length})</option>
            <option value="pending">Pending ({getStatusCount('pending')})</option>
            <option value="in_progress">In Progress ({getStatusCount('in_progress')})</option>
            <option value="resolved">Resolved ({getStatusCount('resolved')})</option>
            <option value="rejected">Rejected ({getStatusCount('rejected')})</option>
          </select>
          <select className="input min-w-[150px] text-sm" value={filters.severity} onChange={e => setFilters({...filters, severity: e.target.value})}>
            <option value="">All Severities ({complaints.length})</option>
            <option value="high">High ({getSeverityCount('high')})</option>
            <option value="medium">Medium ({getSeverityCount('medium')})</option>
            <option value="low">Low ({getSeverityCount('low')})</option>
          </select>
          <select className="input min-w-[180px] text-sm" value={filters.department} onChange={e => setFilters({...filters, department: e.target.value})}>
            <option value="">All Departments ({complaints.length})</option>
            {departments.map(d => (
              <option key={d.id} value={d.id}>
                {d.name} ({getDeptCount(d.id)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center"><LoadingSpinner /></div>
      ) : error ? (
        <div className="glass-panel p-8 text-center border border-rose-500/20">
          <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto mb-3" />
          <p className="text-slate-300">{error}</p>
          <button onClick={fetchComplaints} className="mt-4 btn btn-primary">Retry</button>
        </div>
      ) : filteredComplaints.length === 0 ? (
        <div className="glass-panel p-16 text-center border border-slate-800/50">
          <CheckSquare className="w-12 h-12 text-slate-500 mx-auto mb-4 opacity-50" />
          <h3 className="text-xl font-bold text-slate-300 mb-2">No complaints found</h3>
          <p className="text-slate-500">No records match your current filters.</p>
        </div>
      ) : (
        <div className="glass-panel border border-slate-800/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800 uppercase text-xs tracking-wider">
                <tr>
                  <th className="p-4 font-semibold">ID</th>
                  <th className="p-4 font-semibold">Hazard & AI Info</th>
                  <th className="p-4 font-semibold">Severity</th>
                  <th className="p-4 font-semibold">Status</th>
                  <th className="p-4 font-semibold">Date</th>
                  <th className="p-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredComplaints.map(c => (
                  <tr key={c.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="p-4">
                      <Link to={`/track/${c.id}`} className="font-mono text-indigo-400 hover:underline">
                        #{c.id.substring(0,8)}
                      </Link>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-200 capitalize">
                          {c.hazard_type ? c.hazard_type.replace('_', ' ') : 'Unknown'}
                        </span>
                        {c.is_real_ai && (
                          <span className="text-xs text-indigo-400 flex items-center gap-1 mt-1">
                            <ShieldAlert className="w-3 h-3" />
                            AI Conf: {Math.round((c.ai_confidence || 0) * 100)}%
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        c.severity === 'high' ? 'bg-rose-500/10 text-rose-400' :
                        c.severity === 'medium' ? 'bg-amber-500/10 text-amber-400' :
                        'bg-blue-500/10 text-blue-400'
                      }`}>
                        {c.severity || 'Unknown'}
                      </span>
                    </td>
                    <td className="p-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="p-4 text-slate-400">
                      {format(new Date(c.created_at), 'MMM dd, yyyy')}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        {c.status === 'pending' && (
                          <button onClick={() => handleUpdateStatus(c.id, 'in_progress')} className="btn bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 px-3 py-1.5 text-xs">
                            <Play className="w-3 h-3 mr-1" /> Start
                          </button>
                        )}
                        {c.status === 'in_progress' && (
                          <button onClick={() => handleUpdateStatus(c.id, 'resolved')} className="btn bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 px-3 py-1.5 text-xs">
                            <Check className="w-3 h-3 mr-1" /> Resolve
                          </button>
                        )}
                        <button onClick={() => handleOpenDrawer(c)} className="btn bg-slate-800 text-slate-300 hover:bg-slate-700 px-3 py-1.5 text-xs">
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* SIDE DRAWER */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-lg h-full bg-slate-900 border-l border-slate-700 shadow-2xl overflow-y-auto flex flex-col slide-in-right">
            <div className="sticky top-0 z-10 bg-slate-900/90 backdrop-blur border-b border-slate-800 p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-indigo-400" />
                Override Complaint
              </h2>
              <button onClick={() => setSelectedComplaint(null)} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors">
                ✕
              </button>
            </div>
            
            <div className="p-6 flex-1">
              <div className="mb-6 relative rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
                {selectedComplaint.image_url ? (
                  <>
                    <img src={selectedComplaint.image_url.startsWith('http') ? selectedComplaint.image_url : `${selectedComplaint.image_url}`} alt="Hazard" className="w-full h-auto max-h-64 object-cover" />
                    {/* Simulated YOLOv8 Bounding Box Placeholder */}
                    {selectedComplaint.is_real_ai && (
                      <div className="absolute top-[20%] left-[30%] w-[40%] h-[50%] border-2 border-dashed border-rose-500 bg-rose-500/10 z-10 flex items-start justify-start">
                        <span className="bg-rose-500 text-white text-[9px] font-bold px-1 py-0.5 uppercase tracking-wider shadow-sm">
                          {selectedComplaint.hazard_type.replace('_', ' ')} ({(selectedComplaint.ai_confidence * 100).toFixed(0)}%)
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-40 flex items-center justify-center text-slate-600 italic">No image provided</div>
                )}
              </div>

              {selectedComplaint.is_real_ai && (
                <div className="mb-6 bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-lg">
                  <h4 className="text-xs uppercase tracking-wider text-indigo-400 font-bold mb-2">AI Analysis Payload</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="block text-slate-500 text-xs">Classification</span>
                      <span className="text-slate-200 font-medium capitalize">{selectedComplaint.hazard_type.replace('_', ' ')}</span>
                    </div>
                    <div>
                      <span className="block text-slate-500 text-xs">Confidence</span>
                      <span className="text-slate-200 font-medium">{(selectedComplaint.ai_confidence * 100).toFixed(1)}%</span>
                    </div>
                    <div>
                      <span className="block text-slate-500 text-xs">Calculated Severity</span>
                      <span className="text-slate-200 font-medium capitalize">{selectedComplaint.severity}</span>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleOverrideSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Assign Department</label>
                  <select 
                    className="input w-full"
                    value={overrideForm.department_id}
                    onChange={e => setOverrideForm({...overrideForm, department_id: e.target.value})}
                  >
                    <option value="">Unassigned</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Priority Severity</label>
                  <select 
                    className="input w-full"
                    value={overrideForm.severity}
                    onChange={e => setOverrideForm({...overrideForm, severity: e.target.value})}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Global Status</label>
                  <select 
                    className="input w-full"
                    value={overrideForm.status}
                    onChange={e => setOverrideForm({...overrideForm, status: e.target.value})}
                  >
                    <option value="submitted">Submitted</option>
                    <option value="verified">Verified</option>
                    <option value="assigned">Assigned</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Override Notes</label>
                  <textarea 
                    className="input w-full h-24 resize-none"
                    placeholder="Reason for administrative override..."
                    value={overrideForm.notes}
                    onChange={e => setOverrideForm({...overrideForm, notes: e.target.value})}
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button type="submit" className="btn btn-primary flex-1">Save Override</button>
                  <button type="button" onClick={() => setSelectedComplaint(null)} className="btn bg-slate-800 text-slate-300 hover:bg-slate-700 flex-1 border border-slate-700">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminComplaints;
