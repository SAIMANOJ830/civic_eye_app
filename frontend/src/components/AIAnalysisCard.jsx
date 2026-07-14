import React from 'react';
import { Brain, CheckCircle2, AlertTriangle, BarChart, Building, ShieldAlert } from 'lucide-react';

export const getConfidenceBand = (confidence) => {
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

const AIAnalysisCard = ({ aiResult }) => {
  if (!aiResult) return null;

  const getSeverityBadgeClass = (level) => {
    switch (level?.toLowerCase()) {
      case 'critical': return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      case 'high': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'medium': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'low': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="rounded-3xl border border-slate-700/50 bg-slate-900/40 backdrop-blur-md overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="bg-slate-800/40 px-6 py-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Brain className="w-5 h-5 text-primary-400" />
          AI Analysis Report
        </h3>
        <div className="flex items-center gap-2">
          {aiResult.is_valid ? (
            <span className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold bg-emerald-400/10 px-3 py-1 rounded-full border border-emerald-400/20">
              <CheckCircle2 className="w-3.5 h-3.5" /> Quality Verified
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-rose-400 text-xs font-bold bg-rose-400/10 px-3 py-1 rounded-full border border-rose-400/20">
              <AlertTriangle className="w-3.5 h-3.5" /> Validation Rejected
            </span>
          )}

          {aiResult.is_real_ai ? (
            <span className={`text-[10px] uppercase font-mono font-bold tracking-wider px-2.5 py-1 rounded-md border ${aiResult.detection_source === 'Civic Hazard AI' ? 'text-purple-400 bg-purple-500/10 border-purple-400/20' : 'text-blue-400 bg-blue-500/10 border-blue-400/20'}`}>
              {aiResult.detection_source || 'YOLOv8 Engine'}
            </span>
          ) : (
            <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-400/20">
              Heuristic Fallback
            </span>
          )}
        </div>
      </div>
      
      {/* Body */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-5">
          {/* Detected Hazard */}
          <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-950/20 border border-slate-800/50">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0 border border-blue-500/20">
              <BarChart className="w-5 h-5 text-blue-400" />
            </div>
            <div className="flex-grow">
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Detected Hazard Type</div>
              <div className="text-white font-bold text-lg capitalize">{aiResult.hazard_type.replace(/_/g, ' ')}</div>
              <div className="flex items-center gap-2 mt-2">
                <div className="h-2 flex-grow bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.round(aiResult.confidence * 100)}%` }}
                  />
                </div>
                <span className="text-xs font-mono font-black text-blue-400">{Math.round(aiResult.confidence * 100)}%</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                {(() => {
                  const band = getConfidenceBand(aiResult.confidence);
                  return (
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md border ${band.color}`}>
                      {band.label}
                    </span>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Assigned Department */}
          <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-950/20 border border-slate-800/50">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center flex-shrink-0 border border-purple-500/20">
              <Building className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Assigned Department (Smart Route)</div>
              <div className="text-white font-bold text-md">{aiResult.assigned_department}</div>
            </div>
          </div>

          {/* AI Contextual Reasoning & Secondary Hazards */}
          {(aiResult.ai_reasoning || aiResult.secondary_hazard) && (
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-indigo-950/20 border border-indigo-900/30">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0 border border-indigo-500/20">
                <Brain className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <div className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider mb-1">Context Engine Reasoning</div>
                {aiResult.ai_reasoning && (
                  <div className="text-indigo-100 text-sm leading-relaxed mb-2 font-medium">
                    {aiResult.ai_reasoning}
                  </div>
                )}
                {aiResult.secondary_hazard && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/80 border border-slate-700">
                    <span className="text-[10px] uppercase text-slate-400 font-bold">Secondary Hazard:</span>
                    <span className="text-xs font-bold text-slate-200 capitalize">{aiResult.secondary_hazard.replace(/_/g, ' ')}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* Severity Assessment */}
          <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-950/20 border border-slate-800/50">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center flex-shrink-0 border border-orange-500/20">
              <ShieldAlert className="w-5 h-5 text-orange-400" />
            </div>
            <div className="flex-grow">
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Severity Assessment</div>
              <div className="flex items-center justify-between gap-4">
                <span className={`px-3 py-1 rounded-lg text-xs font-bold border uppercase tracking-wider ${getSeverityBadgeClass(aiResult.severity_level)}`}>
                  {aiResult.severity_level}
                </span>
                <span className="text-2xl font-black text-white font-mono">{aiResult.severity_score}<span className="text-xs text-slate-500 font-normal">/100</span></span>
              </div>
              
              {aiResult.reasons && aiResult.reasons.length > 0 && (
                <div className="mt-4 p-3 rounded-xl bg-slate-950/30 border border-slate-800/80 space-y-1.5 text-xs text-slate-400 font-medium">
                  <div className="text-[10px] text-slate-300 font-bold uppercase tracking-wider mb-1">Risk Factors Detected:</div>
                  {aiResult.reasons.map((reason, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 flex-shrink-0" />
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Validation Warnings */}
          {!aiResult.is_valid && (
            <div className={`p-4 rounded-2xl text-sm flex items-start gap-3 w-full ${aiResult.validation_message?.toLowerCase().includes("unavailable") ? 'bg-amber-500/10 border border-amber-500/20 text-amber-300' : 'bg-rose-500/10 border border-rose-500/20 text-rose-300'}`}>
              <AlertTriangle className={`w-5 h-5 mt-0.5 flex-shrink-0 ${aiResult.validation_message?.toLowerCase().includes("unavailable") ? 'text-amber-400' : 'text-rose-400'}`} />
              <div>
                <div className={`font-bold ${aiResult.validation_message?.toLowerCase().includes("unavailable") ? 'text-amber-200' : 'text-rose-200'}`}>
                  {aiResult.validation_message?.toLowerCase().includes("unavailable") ? 'AI Model Offline' : 'Image Validation Alert'}
                </div>
                <div className="text-xs mt-1 leading-relaxed">
                  {aiResult.validation_message} {aiResult.validation_message?.toLowerCase().includes("unavailable") ? 'Complaint can still be submitted and will be reviewed manually.' : 'Please upload a clearer photo of the actual hazard to proceed.'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIAnalysisCard;
