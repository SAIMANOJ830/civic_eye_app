import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { complaintsAPI } from '../services/api';
import useGeolocation from '../hooks/useGeolocation';
import ImageUpload from '../components/ImageUpload';
import LocationPickerMap from '../components/LocationPickerMap';
import AIAnalysisCard from '../components/AIAnalysisCard';
import { MapPin, Loader2, Sparkles, AlertTriangle, Map } from 'lucide-react';
import toast from 'react-hot-toast';



const SubmitComplaint = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [address, setAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // AI Analysis states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [analyzedImageUrl, setAnalyzedImageUrl] = useState(null);

  const [manualLocation, setManualLocation] = useState(null);
  const [isMapOpen, setIsMapOpen] = useState(false);

  const { latitude: gpsLat, longitude: gpsLng, loading: geoLoading, error: geoError, getLocation } = useGeolocation();
  const navigate = useNavigate();

  const activeLat = manualLocation ? manualLocation[0] : gpsLat;
  const activeLng = manualLocation ? manualLocation[1] : gpsLng;

  const handleImageSelect = (file) => {
    setImage(file);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setAiResult(null); // Reset AI result when image changes
  };

  const clearImage = () => {
    setImage(null);
    setPreview(null);
    setAiResult(null);
    setAnalyzedImageUrl(null);
  };

  const handleGetLocation = () => {
    setManualLocation(null);
    getLocation();
    setAiResult(null);
  };

  const handleMapConfirm = (position) => {
    setManualLocation(position);
    setIsMapOpen(false);
    setAiResult(null);
  };

  const handleAnalyze = async () => {
    if (!image) return toast.error('Please upload an image first');
    if (!activeLat || !activeLng) return toast.error('Please provide location coordinates');

    setIsAnalyzing(true);
    const formData = new FormData();
    formData.append('image', image);
    formData.append('latitude', activeLat);
    formData.append('longitude', activeLng);
    if (description) formData.append('description', description);

    try {
      const response = await complaintsAPI.analyze(formData);
      setAiResult(response.data.ai_result);
      setAnalyzedImageUrl(response.data.image_url);
      
      if (!response.data.ai_result.is_valid) {
        toast.error(response.data.ai_result.validation_message || 'AI flagged this image as invalid.', { duration: 5000 });
      } else {
        toast.success('AI Analysis complete!');
      }
    } catch (error) {
      console.error('Analysis failed:', error);
      toast.error(error.response?.data?.detail || 'AI analysis temporarily unavailable. You can still submit your complaint.');
      // Fallback result to allow submission
      setAiResult({
        is_valid: true,
        hazard_type: 'other',
        confidence: 0,
        severity_score: 0,
        severity_level: 'low',
        assigned_department: 'General Municipal Department',
        is_fallback: true
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // If no analysis yet, try once, but if it fails handleAnalyze will set a fallback
    if (!aiResult) {
      await handleAnalyze();
      return; 
    }

    setIsSubmitting(true);
    
    const formData = new FormData();
    // Use the already uploaded image URL if available
    if (analyzedImageUrl) {
      formData.append('image_url', analyzedImageUrl);
    } else {
      formData.append('image', image);
    }
    
    formData.append('title', title);
    if (description) formData.append('description', description);
    formData.append('latitude', activeLat);
    formData.append('longitude', activeLng);
    if (address) formData.append('address', address);
    formData.append('location_source', manualLocation ? 'manual' : 'gps');
    
    if (aiResult && !aiResult.is_fallback) {
      formData.append('ai_result_str', JSON.stringify(aiResult));
    }

    try {
      const response = await complaintsAPI.submit(formData);
      toast.success('Complaint submitted successfully!');
      navigate(`/track/${response.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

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
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      <div className="mb-8 text-center sm:text-left">
        <h1 className="text-3xl font-bold text-white flex flex-col sm:flex-row items-center gap-2 justify-center sm:justify-start">
          Report a Hazard
          <span className="badge badge-blue"><Sparkles className="w-3 h-3"/> AI Powered</span>
        </h1>
        <p className="mt-2 text-slate-400">Our AI will automatically categorize and route your report to the correct department.</p>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="bg-primary-500/10 p-4 border-b border-primary-500/20 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-primary-400 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-primary-100">
            Ensure the hazard is clearly visible in your photo. Our AI validation system will automatically detect hazard types and assign them to the relevant municipal departments.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8">
          
          {/* Step 1: Image */}
          <section className="relative">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]">1</div>
              <h2 className="text-xl font-bold text-white tracking-tight">Photographic Evidence</h2>
            </div>
            <div className="pl-12">
              <ImageUpload 
                onImageSelect={handleImageSelect} 
                selectedFile={image}
                previewUrl={preview}
                clearImage={clearImage}
              />
            </div>
          </section>

          {/* Step 2: Location */}
          <section className="relative mt-12">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]">2</div>
              <h2 className="text-xl font-bold text-white tracking-tight">Location Details</h2>
            </div>
            <div className="pl-12 space-y-6">
              <div className="flex flex-col gap-4 p-5 rounded-2xl bg-slate-900/50 border border-slate-700/50">
                <div className="flex flex-col sm:flex-row gap-4 w-full">
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    disabled={geoLoading}
                    className={`btn flex-1 ${!manualLocation && gpsLat ? 'btn-success shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'btn-secondary shadow-[0_0_15px_rgba(59,130,246,0.1)] hover:border-emerald-500/50 hover:text-emerald-400'}`}
                  >
                    {geoLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2"/> : <MapPin className="w-4 h-4 mr-2"/>}
                    {!manualLocation && gpsLat ? 'GPS Acquired' : 'Use Current Location'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMapOpen(true)}
                    className={`btn flex-1 ${manualLocation ? 'btn-success shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'btn-primary shadow-[0_0_15px_rgba(59,130,246,0.3)]'}`}
                  >
                    <Map className="w-4 h-4 mr-2" />
                    {manualLocation ? 'Map Location Picked' : 'Pick on Map'}
                  </button>
                </div>
                
                {activeLat && (
                  <span className="text-sm font-mono font-bold text-emerald-400 bg-emerald-400/10 px-4 py-2 rounded-lg border border-emerald-400/20 text-center sm:text-left mt-2">
                    Coordinates: {activeLat.toFixed(6)}, {activeLng.toFixed(6)}
                    <span className="ml-2 text-xs opacity-75">
                      ({manualLocation ? 'Manual' : 'GPS'})
                    </span>
                  </span>
                )}
                {geoError && !manualLocation && <span className="text-sm font-semibold text-rose-400 bg-rose-500/10 px-4 py-2 rounded-lg border border-rose-500/20">{geoError}</span>}
              </div>

              <div>
                <label className="input-label" htmlFor="address">Landmark / Approximate Address (Optional)</label>
                <input
                  id="address"
                  type="text"
                  className="input"
                  placeholder="e.g. Near Central Park main gate"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
            </div>
          </section>

          {/* Step 3: Details */}
          <section className="relative mt-12">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]">3</div>
              <h2 className="text-xl font-bold text-white tracking-tight">Incident Description</h2>
            </div>
            <div className="pl-12 space-y-5">
              <div>
                <label className="input-label" htmlFor="title">Incident Title</label>
                <input
                  id="title"
                  type="text"
                  required
                  className="input text-lg font-medium"
                  placeholder="e.g. Deep Pothole on Main Street"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="input-label" htmlFor="description">Additional Details (Optional)</label>
                <textarea
                  id="description"
                  rows={4}
                  className="input resize-none"
                  placeholder="Any other helpful information for the repair team..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>
          </section>

          {/* AI Analysis Result Display */}
          {aiResult && (
            <section className="animate-slide-up mt-8">
              <AIAnalysisCard aiResult={aiResult} />
            </section>
          )}

          <hr className="border-slate-800" />

          <div className="flex justify-end gap-4">
            {!aiResult && (
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzing || !image || !activeLat}
                className="btn btn-secondary btn-lg min-w-[200px]"
              >
                {isAnalyzing ? (
                  <><Loader2 className="w-5 h-5 animate-spin mr-2"/> Analyzing...</>
                ) : (
                  <><Sparkles className="w-5 h-5 mr-2 text-primary-400"/> Analyze Hazard</>
                )}
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isAnalyzing || !image || !activeLat || (aiResult && !aiResult.is_valid && !aiResult.validation_message?.toLowerCase().includes("unavailable"))}
              className="btn btn-primary btn-lg min-w-[200px] shadow-[0_0_20px_rgba(59,130,246,0.3)]"
            >
              {isSubmitting ? (
                <><Loader2 className="w-5 h-5 animate-spin mr-2"/> Submitting...</>
              ) : (
                aiResult ? 'Confirm & Submit' : 'Submit Complaint'
              )}
            </button>
          </div>
        </form>
      </div>

      {isMapOpen && (
        <LocationPickerMap 
          onConfirm={handleMapConfirm} 
          onCancel={() => setIsMapOpen(false)} 
          initialPosition={manualLocation || (gpsLat ? [gpsLat, gpsLng] : null)}
        />
      )}
    </div>
  );
};

export default SubmitComplaint;
