import React, { useEffect, useState } from 'react';
import { departmentsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import HazardMap from '../components/HazardMap';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid, Legend } from 'recharts';
import { AlertOctagon, CheckCircle2, Clock, Map, AlertTriangle, Activity, Percent, Filter, UserCircle2, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const DepartmentView = () => {
  const [stats, setStats] = useState(null);
  const [heatmap, setHeatmap] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ status: '', severity: '', hazard_type: '' });

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: 1, per_page: 20 };
      if (filters.status) params.status = filters.status;
      if (filters.severity) params.severity = filters.severity;
      if (filters.hazard_type) params.hazard_type = filters.hazard_type;

      const [statsRes, heatmapRes, complaintsRes] = await Promise.all([
        departmentsAPI.getStats(),
        departmentsAPI.getHeatmap(),
        departmentsAPI.listComplaints(params)
      ]);
      setStats(statsRes.data);
      setHeatmap(heatmapRes.data);
      setComplaints(complaintsRes.data.complaints);
    } catch (err) {
      console.error('Failed to load dashboard', err);
      setError('Unable to load department dashboard. Please check your connection.');
      toast.error('Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [filters]);

  if (loading && !stats) return <LoadingSpinner fullScreen />;

  if (error && !stats) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="glass-panel p-8 text-center max-w-md border border-rose-500/20 flex flex-col items-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Error Loading Dashboard</h3>
          <p className="text-slate-300 text-sm mb-6">{error}</p>
          <button onClick={fetchDashboard} className="btn btn-primary shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const resolutionRate = stats.total_complaints > 0 
    ? Math.round((stats.resolved_complaints / stats.total_complaints) * 100) 
    : 0;

  const chartData = stats?.by_hazard_type ? Object.entries(stats.by_hazard_type).map(([key, value]) => ({
    name: key.replace('_', ' ').toUpperCase(),
    count: value
  })).sort((a, b) => b.count - a.count) : [];

  // Mock data for charts not supported by backend yet
  const monthlyData = [
    { name: 'Jan', count: 45 }, { name: 'Feb', count: 52 }, { name: 'Mar', count: 38 },
    { name: 'Apr', count: 65 }, { name: 'May', count: 48 }, { name: 'Jun', count: stats.total_complaints || 72 }
  ];

  const severityTrends = [
    { name: 'Jan', high: 12, medium: 20, low: 13 },
    { name: 'Feb', high: 15, medium: 25, low: 12 },
    { name: 'Mar', high: 10, medium: 18, low: 10 },
    { name: 'Apr', high: 22, medium: 30, low: 13 },
    { name: 'May', high: 14, medium: 22, low: 12 },
    { name: 'Jun', high: stats.high_severity_count || 18, medium: 28, low: 26 }
  ];

  const aiDetectionTrends = [
    { name: 'Jan', aiDetected: 30, manual: 15 },
    { name: 'Feb', aiDetected: 40, manual: 12 },
    { name: 'Mar', aiDetected: 35, manual: 3 },
    { name: 'Apr', aiDetected: 60, manual: 5 },
    { name: 'May', aiDetected: 45, manual: 3 },
    { name: 'Jun', aiDetected: 68, manual: 4 }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Department Analytics Dashboard</h1>
        <p className="mt-2 text-slate-400">System-wide statistics, interactive mapping, and management.</p>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard title="Total Complaints" value={stats.total_complaints} color="primary" Icon={Map} subtitle={`+${stats.today_complaints} today`} />
        <StatCard title="Resolved" value={stats.resolved_complaints} color="emerald" Icon={CheckCircle2} subtitle="Successfully closed" />
        <StatCard title="Pending" value={stats.pending_complaints + stats.in_progress_complaints} color="amber" Icon={Clock} subtitle="In progress or waiting" />
        <StatCard title="Resolution Rate" value={`${resolutionRate}%`} color="indigo" Icon={Percent} subtitle="Overall clearance rate" />
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 lg:grid-cols-2 mb-8">
        
        {/* Hazard Distribution */}
        <div className="glass-card p-6 h-[350px] flex flex-col">
          <h3 className="text-md font-semibold text-white mb-4">Hazard Distribution</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 0, left: 30, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={true} vertical={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} width={100} />
                <Tooltip 
                  cursor={{fill: '#1e293b'}}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#3b82f6' : index === 1 ? '#60a5fa' : '#64748b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Complaints */}
        <div className="glass-card p-6 h-[350px] flex flex-col">
          <h3 className="text-md font-semibold text-white mb-4">Monthly Complaints</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }} />
                <Area type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Trends */}
        <div className="glass-card p-6 h-[350px] flex flex-col">
          <h3 className="text-md font-semibold text-white mb-4">Severity Trends</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={severityTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="high" name="High" stroke="#f43f5e" strokeWidth={3} dot={{ r: 4, fill: '#f43f5e', strokeWidth: 0 }} />
                <Line type="monotone" dataKey="medium" name="Medium" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4, fill: '#f59e0b', strokeWidth: 0 }} />
                <Line type="monotone" dataKey="low" name="Low" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981', strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Detection Trends */}
        <div className="glass-card p-6 h-[350px] flex flex-col">
          <h3 className="text-md font-semibold text-white mb-4">AI Detection Trends</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aiDetectionTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="aiDetected" name="AI Detected" stackId="a" fill="#8b5cf6" radius={[0, 0, 4, 4]} />
                <Bar dataKey="manual" name="Manual Entry" stackId="a" fill="#475569" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Map Section */}
      <div className="glass-card p-6 h-[400px] flex flex-col mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">Complaint Density Heatmap</h3>
        <div className="h-[400px] w-full">
          <HazardMap points={heatmap} />
        </div>
      </div>

      {/* Table & Filters Section */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-4">
          <h2 className="text-xl font-bold text-white">Recent Complaints Table</h2>
          
          <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 p-2 rounded-xl">
            <Filter className="w-4 h-4 text-slate-500 ml-2" />
            
            <select 
              className="bg-transparent text-sm text-slate-300 outline-none cursor-pointer p-1"
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>

            <div className="w-px h-5 bg-slate-700"></div>

            <select 
              className="bg-transparent text-sm text-slate-300 outline-none cursor-pointer p-1"
              value={filters.severity}
              onChange={(e) => setFilters({...filters, severity: e.target.value})}
            >
              <option value="">All Severities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <div className="w-px h-5 bg-slate-700"></div>

            <select 
              className="bg-transparent text-sm text-slate-300 outline-none cursor-pointer p-1"
              value={filters.hazard_type}
              onChange={(e) => setFilters({...filters, hazard_type: e.target.value})}
            >
              <option value="">All Hazards</option>
              {Object.keys(stats.by_hazard_type).map(h => (
                <option key={h} value={h}>{h.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="glass-panel overflow-hidden border border-slate-700/50 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)]">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-900/80 text-xs uppercase text-slate-400 border-b border-slate-800 backdrop-blur-md">
              <tr>
                <th className="px-6 py-4 font-bold tracking-wider">Issue</th>
                <th className="px-6 py-4 font-bold tracking-wider">Citizen</th>
                <th className="px-6 py-4 font-bold tracking-wider">AI Assess</th>
                <th className="px-6 py-4 font-bold tracking-wider">Status</th>
                <th className="px-6 py-4 font-bold tracking-wider text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 bg-slate-900/30">
              {complaints.map((c) => (
                <tr key={c.id} className="hover:bg-slate-800/40 transition-colors duration-200 group">
                  <td className="px-6 py-5">
                    <div className="font-bold text-white mb-1">
                      <Link to={`/track/${c.id}`} className="group-hover:text-primary-400 transition-colors">{c.title}</Link>
                    </div>
                    <div className="text-xs text-slate-500 font-medium">{format(new Date(c.created_at), 'MMM d, yyyy HH:mm')}</div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2">
                      <div className="bg-slate-800 p-1.5 rounded-full"><UserCircle2 className="w-4 h-4 text-slate-400" /></div>
                      <span className="font-medium text-slate-200">{c.citizen_name || 'Citizen'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="capitalize font-semibold text-slate-200">{c.hazard_type?.replace('_', ' ') || '-'}</div>
                    <div className={`text-xs mt-1 font-bold tracking-wider uppercase ${c.severity==='high'?'text-rose-400':c.severity==='medium'?'text-amber-400':'text-emerald-400'}`}>
                      {c.severity || '-'}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <StatusBadge status={c.status} />
                    {c.department_name && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-2.5 font-medium">
                        <Building2 className="w-3.5 h-3.5" /> {c.department_name}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-5 text-right">
                    <Link to={`/track/${c.id}`} className="text-xs font-bold uppercase tracking-wider text-primary-400 hover:text-primary-300 transition-colors bg-primary-500/10 hover:bg-primary-500/20 px-3 py-1.5 rounded-lg border border-primary-500/20">
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
              {complaints.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-16 text-center">
                    <div className="text-slate-400 font-medium text-lg">No complaints found.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default DepartmentView;
