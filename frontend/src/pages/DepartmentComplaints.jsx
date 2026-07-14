import React, { useEffect, useState } from 'react';
import { departmentsAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { format } from 'date-fns';
import { Search, Filter, AlertTriangle, CheckSquare, Download, CheckCircle2, Play, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useSearchParams } from 'react-router-dom';

const DepartmentComplaints = () => {
  const [searchParams] = useSearchParams();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ 
    status: searchParams.get('status') || '', 
    severity: '', 
    hazard_type: '', 
    search: '' 
  });
  const [error, setError] = useState(null);
  
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');

  // Sync URL query params changes to state (when clicking sidebar links while already on the page)
  useEffect(() => {
    const statusParam = searchParams.get('status') || '';
    setFilters(prev => ({ ...prev, status: statusParam }));
  }, [searchParams]);

  useEffect(() => {
    fetchComplaints();
    const interval = setInterval(() => {
      fetchComplaints(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [filters.status, filters.severity, filters.hazard_type]);

  const fetchComplaints = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const params = { page: 1, per_page: 100 };
      if (filters.status) params.status = filters.status;
      if (filters.severity) params.severity = filters.severity;
      if (filters.hazard_type) params.hazard_type = filters.hazard_type;
      
      const res = await departmentsAPI.listComplaints(params);
      const newComplaints = res.data?.complaints || [];
      setComplaints(newComplaints);
      if (!silent) {
        setSelectedIds([]);
      } else {
        setSelectedIds(prev => prev.filter(id => newComplaints.some(c => c.id === id)));
      }
    } catch (err) {
      console.error('Failed to load complaints', err);
      if (!silent) {
        setError('Unable to load complaints.');
        toast.error('Failed to load complaints');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await departmentsAPI.updateStatus(id, { status, notes: `Status updated to ${status}` });
      toast.success('Status updated');
      fetchComplaints();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleBulkUpdate = async () => {
    if (!bulkStatus) return toast.error('Select a status');
    if (selectedIds.length === 0) return toast.error('Select at least one complaint');
    
    try {
      await Promise.all(selectedIds.map(id => 
        departmentsAPI.updateStatus(id, { status: bulkStatus, notes: 'Bulk update' })
      ));
      toast.success(`Updated ${selectedIds.length} complaints`);
      setBulkStatus('');
      fetchComplaints();
    } catch (error) {
      toast.error('Some updates failed');
      fetchComplaints();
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
    a.download = `complaints_report_${format(new Date(), 'yyyyMMdd')}.csv`;
    a.click();
    toast.success('Report exported successfully');
  };

  const toggleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(x => x !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredComplaints.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredComplaints.map(c => c.id));
    }
  };

  const filteredComplaints = (complaints || []).filter(c => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (!c.id.toLowerCase().includes(q) && !(c.title || '').toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-white">Complaint Management</h1>
          <p className="mt-2 text-slate-400">View, search, filter, and process city complaints.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search ID or Title..." 
              className="input pl-9 py-2 text-sm w-48 bg-slate-900 border-slate-800 focus:border-blue-500"
              value={filters.search}
              onChange={e => setFilters({...filters, search: e.target.value})}
            />
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl">
            <Filter className="w-4 h-4 text-slate-500 ml-1.5" />
            <select className="bg-transparent text-sm text-slate-300 outline-none p-1 border-r border-slate-700" value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})}>
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="verified">Verified</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <select className="bg-transparent text-sm text-slate-300 outline-none p-1 border-r border-slate-700" value={filters.hazard_type} onChange={e => setFilters({...filters, hazard_type: e.target.value})}>
              <option value="">All Hazards</option>
              <option value="pothole">Pothole</option>
              <option value="garbage">Garbage</option>
              <option value="broken_streetlight">Streetlight</option>
              <option value="water_leakage">Water Leak</option>
              <option value="road_damage">Road Damage</option>
            </select>
            <select className="bg-transparent text-sm text-slate-300 outline-none p-1" value={filters.severity} onChange={e => setFilters({...filters, severity: e.target.value})}>
              <option value="">All Severities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      <div className="mb-4 flex items-center justify-between bg-slate-900/50 p-3 rounded-xl border border-slate-800">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-300 bg-slate-800 px-3 py-1 rounded-lg">
            {selectedIds.length} Selected
          </span>
          <select 
            className="input py-1.5 text-sm bg-slate-900 border-slate-700 w-40"
            value={bulkStatus}
            onChange={e => setBulkStatus(e.target.value)}
          >
            <option value="">Select Status...</option>
            <option value="assigned">Accept (Assign)</option>
            <option value="in_progress">Start Work</option>
            <option value="resolved">Resolve</option>
          </select>
          <button 
            onClick={handleBulkUpdate}
            disabled={!bulkStatus || selectedIds.length === 0}
            className="btn btn-primary btn-sm disabled:opacity-50"
          >
            Update Status
          </button>
        </div>
        
        <button onClick={exportReport} className="btn btn-secondary btn-sm flex items-center gap-2 border-slate-700">
          <Download className="w-4 h-4" /> Export Report
        </button>
      </div>

      <div className="glass-panel overflow-hidden border border-slate-700/50 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)]">
        {loading ? (
          <LoadingSpinner />
        ) : error ? (
          <div className="p-12 text-center text-rose-400 font-medium">{error}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300 min-w-[900px]">
              <thead className="bg-slate-900/80 text-xs uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-4 w-12 text-center">
                    <input 
                      type="checkbox" 
                      className="rounded border-slate-700 bg-slate-800 text-blue-500 focus:ring-blue-500"
                      checked={selectedIds.length === filteredComplaints.length && filteredComplaints.length > 0}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="px-4 py-4 font-bold">Complaint ID</th>
                  <th className="px-4 py-4 font-bold">Hazard Type</th>
                  <th className="px-4 py-4 font-bold">AI Confidence</th>
                  <th className="px-4 py-4 font-bold">Severity</th>
                  <th className="px-4 py-4 font-bold">Date</th>
                  <th className="px-4 py-4 font-bold">Status</th>
                  <th className="px-4 py-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 bg-slate-900/30">
                {filteredComplaints && filteredComplaints.length > 0 ? (
                  filteredComplaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-4 text-center">
                        <input 
                        type="checkbox" 
                        className="rounded border-slate-700 bg-slate-800 text-blue-500 focus:ring-blue-500"
                        checked={selectedIds.includes(c.id)}
                        onChange={() => toggleSelect(c.id)}
                      />
                    </td>
                    <td className="px-4 py-4 font-mono text-slate-400 text-xs uppercase">
                      {c.id.substring(0,8)}
                    </td>
                    <td className="px-4 py-4 capitalize font-medium text-slate-200">
                      {c.hazard_type?.replace('_', ' ') || '-'}
                    </td>
                    <td className="px-4 py-4">
                      {c.ai_confidence ? (
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${c.ai_confidence > 0.8 ? 'bg-emerald-500' : 'bg-amber-500'}`} 
                              style={{ width: `${c.ai_confidence * 100}%` }}
                            ></div>
                          </div>
                          <span className="text-xs font-bold">{(c.ai_confidence * 100).toFixed(0)}%</span>
                        </div>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-xs font-bold uppercase tracking-wider ${
                        c.severity==='high'?'text-rose-400':c.severity==='medium'?'text-amber-400':'text-emerald-400'
                      }`}>{c.severity || '-'}</span>
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-slate-400">
                      {format(new Date(c.created_at), 'MMM d, yyyy')}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {/* Quick Actions based on status */}
                        {(c.status === 'submitted' || c.status === 'verified') && (
                          <button onClick={() => handleUpdateStatus(c.id, 'assigned')} className="text-xs flex items-center gap-1 font-semibold text-blue-400 hover:text-blue-300 bg-blue-500/10 px-2 py-1 rounded">
                            <CheckSquare className="w-3 h-3"/> Accept
                          </button>
                        )}
                        {c.status === 'assigned' && (
                          <button onClick={() => handleUpdateStatus(c.id, 'in_progress')} className="text-xs flex items-center gap-1 font-semibold text-amber-400 hover:text-amber-300 bg-amber-500/10 px-2 py-1 rounded">
                            <Play className="w-3 h-3"/> Start Work
                          </button>
                        )}
                        {c.status === 'in_progress' && (
                          <button onClick={() => handleUpdateStatus(c.id, 'resolved')} className="text-xs flex items-center gap-1 font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 px-2 py-1 rounded">
                            <Check className="w-3 h-3"/> Resolve
                          </button>
                        )}
                        
                        <Link to={`/track/${c.id}`} className="text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white transition-colors bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded border border-slate-600">
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
                ) : (
                  <tr>
                    <td colSpan="8" className="px-6 py-16 text-center text-slate-400 text-lg">
                      No complaints found matching this status.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DepartmentComplaints;
