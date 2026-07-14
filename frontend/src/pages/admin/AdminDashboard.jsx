import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { departmentsAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import HazardMap from '../../components/HazardMap';
import StatCard from '../../components/StatCard';
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, Cell } from 'recharts';
import { AlertOctagon, CheckCircle2, Clock, Map, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [heatmap, setHeatmap] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleOpenDetails = (id) => {
    navigate(`/admin/complaints?id=${id}`);
  };

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, heatmapRes] = await Promise.all([
        departmentsAPI.getStats(),
        departmentsAPI.getHeatmap(),
      ]);
      console.log("Dashboard Stats Response:", statsRes.data);
      console.log("Heatmap Points Data:", heatmapRes.data);
      setStats(statsRes.data);
      setHeatmap(heatmapRes.data);
    } catch (err) {
      console.error('Failed to load admin dashboard', err);
      setError('Unable to load dashboard metrics. Please check your connection.');
      toast.error('Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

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
  })) : [];

  const severityTrends = [
    { name: 'Jan', high: 12, medium: 20, low: 13 },
    { name: 'Feb', high: 15, medium: 25, low: 12 },
    { name: 'Mar', high: 10, medium: 18, low: 10 },
    { name: 'Apr', high: 22, medium: 30, low: 13 },
    { name: 'May', high: 14, medium: 22, low: 12 },
    { name: 'Jun', high: stats.high_severity_count || 18, medium: 28, low: 26 }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Admin Overview</h1>
          <p className="text-slate-400 mt-1 text-sm">Global operations and complaint analytics across all departments.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard 
          title="Total Complaints" 
          value={stats.total_complaints} 
          icon={Map} 
          trend="+12% from last month"
          color="blue"
        />
        <StatCard 
          title="Pending / In Progress" 
          value={stats.pending_complaints} 
          icon={Clock} 
          trend="Needs attention"
          color="amber"
        />
        <StatCard 
          title="High Severity" 
          value={stats.high_severity_count} 
          icon={AlertOctagon} 
          trend="Critical priority"
          color="rose"
        />
        <StatCard 
          title="Resolution Rate" 
          value={`${resolutionRate}%`} 
          icon={CheckCircle2} 
          trend="City-wide average"
          color="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Main Chart */}
        <div className="lg:col-span-2 glass-panel p-6">
          <h3 className="text-lg font-bold text-slate-100 mb-6">Severity Trends (6 Months)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={severityTrends}>
                <defs>
                  <linearGradient id="colorHigh" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorMedium" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" tick={{fill: '#64748b'}} axisLine={false} tickLine={false} />
                <YAxis stroke="#64748b" tick={{fill: '#64748b'}} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                  itemStyle={{ color: '#e2e8f0' }}
                />
                <Legend />
                <Area type="monotone" dataKey="high" name="High Severity" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorHigh)" />
                <Area type="monotone" dataKey="medium" name="Medium Severity" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorMedium)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hazard Breakdown */}
        <div className="glass-panel p-6 flex flex-col">
          <h3 className="text-lg font-bold text-slate-100 mb-6">Hazards Breakdown</h3>
          <div className="flex-1 min-h-[300px] w-full" style={{ minHeight: '300px' }}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 0, left: 30, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={true} vertical={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} width={100} />
                <Tooltip 
                  cursor={{fill: '#1e293b'}}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : index === 1 ? '#8b5cf6' : '#64748b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mb-8">
        <h3 className="text-xl font-bold text-slate-100 mb-4 flex items-center gap-2">
          <Map className="w-5 h-5 text-indigo-400" />
          Global Hazard Heatmap
        </h3>
        <div className="h-[400px] w-full">
          <HazardMap 
            points={heatmap} 
            center={[37.7749, -122.4194]} 
            zoom={12} 
            onOpenDetails={handleOpenDetails}
          />
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
