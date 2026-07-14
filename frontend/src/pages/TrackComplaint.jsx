import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { complaintsAPI, departmentsAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import HazardMap from '../components/HazardMap';
import { useAuth } from '../context/AuthContext';
import { MapPin, Calendar, Sparkles, Building2, User, ArrowLeft, AlertTriangle, Upload, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const getConfidenceBand = (confidence) => {
  const confPercent = Math.round(confidence * 100);
  if (confPercent >= 35) {
    return { label: 'High Confidence', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' };
  } else if (confPercent >= 15) {
    return { label: 'Medium Confidence', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' };
  } else if (confPercent >= 5) {
    return { label: 'Low Confidence', color: 'text-rose-400 bg-rose-500/10 border-rose-500/20' };
  } else {
    return { label: 'Very Low Confidence', color: 'text-slate-400 bg-slate-500/10 border-slate-500/20' };
  }
};

const TrackComplaint = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const isDept = user?.role === 'department_staff';
  
  const [complaint, setComplaint] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Resolution State
  const [resolveNotes, setResolveNotes] = useState('');
  const [resolveFile, setResolveFile] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [compRes, timeRes] = await Promise.all([
        complaintsAPI.get(id),
        complaintsAPI.timeline(id)
      ]);
      setComplaint(compRes.data);
      setTimeline(timeRes.data);
    } catch (err) {
      console.error('Failed to fetch complaint tracking info', err);
      setError('Unable to load complaint details. The server may be unreachable.');
      toast.error('Failed to load complaint details.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (status, notes = '') => {
    setActionLoading(true);
    try {
      await departmentsAPI.updateStatus(id, { status, notes });
      toast.success(`Complaint status updated to ${status.replace('_', ' ')}`);
      fetchData();
      if (status === 'resolved') {
        setResolveNotes('');
        setResolveFile(null);
      }
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="glass-panel p-8 text-center max-w-md border border-rose-500/20 flex flex-col items-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Error Loading Complaint</h3>
          <p className="text-slate-300 text-sm mb-6">{error}</p>
          <button onClick={fetchData} className="btn btn-primary shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            Retry
          </button>
        </div>
      </div>
    );
  }
  if (!complaint) return <div className="text-center p-12 text-white">Complaint not found</div>;

  const mapPoints = [{
    latitude: complaint.latitude,
    longitude: complaint.longitude,
    hazard_type: complaint.hazard_type || 'unknown',
    severity: complaint.severity || 'low',
    report_count: 1
  }];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      
      <Link to={-1} className="inline-flex items-center text-sm font-medium text-slate-400 hover:text-white mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
      </Link>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">{complaint.title}</h1>
          <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
            <span className="flex items-center gap-1"><Calendar className="w-4 h-4"/> {format(new Date(complaint.created_at), 'PPP')}</span>
            <span className="flex items-center gap-1 font-mono">ID: {complaint.id.substring(0,8).toUpperCase()}</span>
          </div>
        </div>
        <StatusBadge status={complaint.status} />
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        
        {/* Left Col: Details, Image, Map */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card overflow-hidden">
            <img 
              src={complaint.image_url.startsWith('http') ? complaint.image_url : `${complaint.image_url}`} 
              alt="Hazard" 
              className="w-full h-96 object-cover"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-2">Complaint Information</h3>
              <p className="text-slate-300 leading-relaxed mb-4">
                {complaint.description || 'No additional description provided.'}
              </p>
              <div className="flex items-start gap-2 mt-4 pt-4 border-t border-slate-800">
                <MapPin className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                <span className="text-sm text-slate-400">{complaint.address || `${complaint.latitude}, ${complaint.longitude}`}</span>
              </div>
            </div>

            <div className="glass-card p-0 overflow-hidden h-[250px] relative">
              <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-slate-900/80 to-transparent p-3 pointer-events-none">
                <h3 className="text-sm font-bold text-white drop-shadow-md">Map View</h3>
              </div>
              <HazardMap points={mapPoints} />
            </div>
          </div>

          {complaint.resolution_image_url && (
             <div className="glass-card p-6 border-emerald-500/20">
               <h3 className="text-lg font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                 <CheckCircle2 className="w-5 h-5" /> Resolution Evidence
               </h3>
               <img src={`${complaint.resolution_image_url}`} className="rounded-xl w-full max-h-80 object-cover" />
               {complaint.resolution_notes && (
                 <p className="mt-4 text-slate-300 italic">"{complaint.resolution_notes}"</p>
               )}
             </div>
          )}
        </div>

        {/* Right Col: AI, Assignment, Actions, Timeline */}
        <div className="space-y-6">
          
          <div className="glass-card p-6">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">AI Analysis</h3>
            <div className="space-y-4">
              
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <div>
                  <div className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">Hazard Type</div>
                  <div className="flex items-center gap-2 text-white font-bold capitalize text-lg">
                    <Sparkles className="w-4 h-4 text-primary-400" />
                    {complaint.hazard_type ? complaint.hazard_type.replace('_', ' ') : 'Pending'}
                  </div>
                </div>
              </div>
              
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <div>
                  <div className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">Severity</div>
                  <div className={`font-bold capitalize text-lg ${
                    complaint.severity === 'high' ? 'text-rose-400' :
                    complaint.severity === 'medium' ? 'text-amber-400' : 'text-emerald-400'
                  }`}>
                    {complaint.severity || 'Pending'}
                  </div>
                </div>
              </div>
              
              {complaint.ai_confidence && (
                 <div>
                   <div className="flex justify-between items-end mb-2">
                     <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Confidence</div>
                     <div className="flex items-center gap-2">
                       <div className="text-sm font-bold text-primary-400">{Math.round(complaint.ai_confidence * 100)}%</div>
                     </div>
                   </div>
                   <div className="w-full bg-slate-900 rounded-full h-2 shadow-inner border border-slate-800">
                     <div className="bg-gradient-to-r from-primary-600 to-primary-400 h-2 rounded-full" style={{ width: `${complaint.ai_confidence * 100}%` }}></div>
                   </div>
                 </div>
              )}
            </div>
          </div>

          <div className="glass-card p-6">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Assignment</h3>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-primary-400 border border-slate-700">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Department</div>
                <div className="text-sm font-medium text-white">{complaint.department_name || 'AI Directed Routing'}</div>
              </div>
            </div>
          </div>

          {/* Department Actions Panel */}
          {isDept && complaint.status !== 'resolved' && complaint.status !== 'rejected' && (
            <div className="glass-panel p-6 border-blue-500/30 bg-blue-500/5">
              <h3 className="text-sm font-bold text-blue-400 uppercase tracking-wider mb-4">Department Actions</h3>
              
              {(complaint.status === 'submitted' || complaint.status === 'verified') && (
                <button 
                  onClick={() => handleStatusUpdate('assigned', 'Complaint accepted by department.')}
                  disabled={actionLoading}
                  className="btn btn-primary w-full shadow-[0_0_15px_rgba(59,130,246,0.2)]"
                >
                  Accept Complaint
                </button>
              )}

              {complaint.status === 'assigned' && (
                <button 
                  onClick={() => handleStatusUpdate('in_progress', 'Field team dispatched.')}
                  disabled={actionLoading}
                  className="btn bg-amber-500 hover:bg-amber-600 text-white w-full border-0"
                >
                  Start Work
                </button>
              )}

              {complaint.status === 'in_progress' && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Upload Completion Photo</label>
                    <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-slate-700 border-dashed rounded-xl cursor-pointer bg-slate-900/50 hover:bg-slate-800/50 transition-colors">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-6 h-6 text-slate-500 mb-2" />
                        <p className="text-xs text-slate-400">{resolveFile ? resolveFile.name : 'Click to select photo'}</p>
                      </div>
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => setResolveFile(e.target.files[0])} />
                    </label>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Add Resolution Notes</label>
                    <textarea 
                      className="input w-full min-h-[80px] bg-slate-900 text-sm"
                      placeholder="Describe how the hazard was resolved..."
                      value={resolveNotes}
                      onChange={(e) => setResolveNotes(e.target.value)}
                    ></textarea>
                  </div>
                  <button 
                    onClick={() => handleStatusUpdate('resolved', resolveNotes || 'Hazard resolved.')}
                    disabled={actionLoading}
                    className="btn bg-emerald-500 hover:bg-emerald-600 text-white w-full border-0 flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Resolve Complaint
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Timeline */}
          <div className="glass-panel p-6">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary-400" /> Status Timeline
            </h3>
            <div className="relative pl-8 space-y-8">
              {timeline.map((log, idx) => {
                const isLast = idx === timeline.length - 1;
                return (
                  <div key={log.id} className={`relative ${isLast ? 'timeline-active' : ''}`}>
                    <div className="timeline-dot bg-slate-800"></div>
                    {!isLast && <div className="timeline-line"></div>}
                    
                    <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/50">
                      <div className="text-xs font-semibold text-slate-500 mb-1 tracking-wider uppercase">
                        {format(new Date(log.created_at), 'MMM d, h:mm a')}
                      </div>
                      <div className="text-sm font-bold text-white capitalize flex items-center gap-2">
                        {log.new_status.replace('_', ' ')}
                      </div>
                      {log.notes && (
                        <div className="mt-2 text-sm text-slate-400 italic">
                          "{log.notes}"
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default TrackComplaint;
