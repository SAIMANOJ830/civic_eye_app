import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { complaintsAPI } from '../services/api';
import StatCard from '../components/StatCard';
import ComplaintCard from '../components/ComplaintCard';
import LoadingSpinner from '../components/LoadingSpinner';
import HazardMap from '../components/HazardMap';
import { Plus, Search, MapPin, Camera, AlertTriangle, ArrowRight, Activity, Map as MapIcon } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const CitizenDashboard = () => {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({ total: 0, pending: 0, resolved: 0 });
  const [trackId, setTrackId] = useState('');

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await complaintsAPI.myComplaints({ page: 1, per_page: 50 });
      const data = res.data.complaints;
      setComplaints(data);
      
      setStats({
        total: res.data.total,
        pending: data.filter(c => ['submitted', 'verified', 'assigned', 'in_progress'].includes(c.status)).length,
        resolved: data.filter(c => c.status === 'resolved').length,
      });
    } catch (err) {
      console.error('Failed to fetch complaints', err);
      setError('Unable to fetch your complaints. Please check your connection and try again.');
      toast.error('Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  };

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    if (trackId.trim()) {
      navigate(`/track/${trackId.trim()}`);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="glass-panel p-8 text-center max-w-md border border-rose-500/20 flex flex-col items-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Error Loading Dashboard</h3>
          <p className="text-slate-300 text-sm mb-6">{error}</p>
          <button onClick={fetchComplaints} className="btn btn-primary shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            Retry
          </button>
        </div>
      </div>
    );
  }

  const mapPoints = complaints
    .filter(c => c.latitude && c.longitude)
    .map(c => ({
      latitude: c.latitude,
      longitude: c.longitude,
      hazard_type: c.hazard_type || 'unknown',
      severity: c.severity || 'low',
      report_count: 1
    }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      
      {/* Header & Quick Actions */}
      <div className="mb-8 grid gap-6 lg:grid-cols-2 lg:items-end">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight">Citizen Dashboard</h1>
          <p className="mt-2 text-slate-400 font-medium">Manage your civic reports, track resolutions, and help improve the community.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 lg:justify-end">
          <form onSubmit={handleTrackSubmit} className="relative flex-1 sm:max-w-xs">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input 
                type="text" 
                placeholder="Track Complaint ID..." 
                className="input pl-9 pr-10 py-2.5 w-full bg-slate-900 border-slate-800 focus:border-primary-500"
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
              />
              <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-primary-400 hover:text-primary-300 p-1">
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
          <Link to="/submit" className="btn btn-primary shadow-[0_0_20px_rgba(59,130,246,0.3)] whitespace-nowrap">
            <Plus className="h-5 w-5 mr-1" />
            Report Hazard
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-10">
        
        {/* Statistics Col */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary-400" /> My Impact
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <StatCard title="Total Reported" value={stats.total} color="primary" />
            <StatCard title="Pending Resolution" value={stats.pending} color="amber" />
            <StatCard title="Successfully Resolved" value={stats.resolved} color="emerald" />
          </div>
        </div>

        {/* Map Col */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <MapIcon className="w-5 h-5 text-primary-400" /> My Reports Map
          </h2>
          <div className="glass-card p-0 overflow-hidden h-[332px] relative border border-slate-700/50">
            {mapPoints.length > 0 ? (
              <HazardMap points={mapPoints} />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/50">
                <MapPin className="w-10 h-10 text-slate-600 mb-2" />
                <p className="text-slate-400 text-sm">No mapped reports yet.</p>
              </div>
            )}
            <div className="absolute top-0 inset-x-0 h-12 bg-gradient-to-b from-slate-900/80 to-transparent pointer-events-none z-10" />
          </div>
        </div>

      </div>

      {/* Recent Complaints Widget */}
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Recent Complaints Widget</h2>
      </div>
      
      {complaints.length === 0 ? (
        <div className="glass-light flex flex-col items-center justify-center rounded-2xl p-12 text-center border-dashed">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-800">
            <Camera className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-white">No reports yet</h3>
          <p className="mt-1 text-slate-400 max-w-sm">
            Help improve your city. If you see a pothole or broken streetlight, report it here.
          </p>
          <Link to="/submit" className="btn btn-primary mt-6">
            <Plus className="h-5 w-5 mr-1" /> Create first report
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {complaints.slice(0, 6).map((complaint) => (
            <ComplaintCard key={complaint.id} complaint={complaint} />
          ))}
        </div>
      )}
      
      {complaints.length > 6 && (
        <div className="mt-8 text-center">
          <button className="text-sm font-medium text-primary-400 hover:text-primary-300 transition-colors">
            View All Reports →
          </button>
        </div>
      )}

    </div>
  );
};

export default CitizenDashboard;
