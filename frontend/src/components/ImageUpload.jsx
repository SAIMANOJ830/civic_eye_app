import React, { useCallback, useState, useRef, useEffect } from 'react';
import { UploadCloud, X, Image as ImageIcon, Camera, Aperture } from 'lucide-react';
import toast from 'react-hot-toast';

const ImageUpload = ({ onImageSelect, selectedFile, previewUrl, clearImage }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [stream, setStream] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraOpen(false);
  }, [stream]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const startCamera = async () => {
    console.log("isSecureContext", window.isSecureContext);
    console.log("mediaDevices", navigator.mediaDevices);
    console.log("getUserMedia", navigator.mediaDevices?.getUserMedia);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast('Direct camera access is unavailable in this environment. Please use Take Photo or Gallery Upload.', { icon: 'ℹ️' });
        return;
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      setStream(mediaStream);
      setIsCameraOpen(true);
    } catch (err) {
      console.error('Error accessing camera:', err);
      toast.error('Unable to access camera. Please check permissions.');
    }
  };

  useEffect(() => {
    if (isCameraOpen && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(e => console.error("Video play error:", e));
    }
  }, [isCameraOpen, stream]);

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], "camera_capture.jpg", { type: "image/jpeg" });
          onImageSelect(file);
          stopCamera();
        }
      }, 'image/jpeg', 0.9);
    }
  };

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        onImageSelect(file);
      }
    }
  }, [onImageSelect]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onImageSelect(e.target.files[0]);
    }
  };

  if (isCameraOpen) {
    return (
      <div className="w-full relative overflow-hidden rounded-2xl border border-slate-700/50 bg-black group shadow-lg flex flex-col items-center">
        <video 
          ref={videoRef} 
          className="w-full h-72 object-cover" 
          playsInline 
          muted 
        />
        <canvas ref={canvasRef} className="hidden" />
        
        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4 px-4">
          <button
            type="button"
            onClick={stopCamera}
            className="btn btn-secondary shadow-lg bg-slate-800/80 backdrop-blur-md"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={captureImage}
            className="btn btn-primary shadow-[0_0_20px_rgba(59,130,246,0.5)] bg-blue-600 hover:bg-blue-500 rounded-full w-14 h-14 p-0 flex items-center justify-center border-4 border-white/20"
            title="Capture"
          >
            <Aperture className="w-6 h-6 text-white" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {previewUrl ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-900 group shadow-lg">
          <img 
            src={previewUrl} 
            alt="Preview" 
            className="h-72 w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-slate-950/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100 flex items-center justify-center backdrop-blur-sm">
            <button
              type="button"
              onClick={clearImage}
              className="btn btn-danger shadow-[0_0_20px_rgba(244,63,94,0.4)]"
            >
              <X className="h-5 w-5 mr-2" />
              Remove Image
            </button>
          </div>
        </div>
      ) : (
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`dropzone ${isDragging ? 'active' : ''} p-8 sm:p-12 text-center border-2 border-dashed rounded-2xl transition-all duration-300 ${isDragging ? 'border-primary-500 bg-primary-500/10' : 'border-slate-700 bg-slate-800/30'}`}
        >
          <div className="flex flex-col items-center justify-center space-y-6">
            <div className={`rounded-2xl p-5 transition-colors duration-300 ${isDragging ? 'bg-primary-500/20 text-primary-400' : 'bg-slate-800/80 text-slate-400 shadow-inner'}`}>
              <ImageIcon className={`h-10 w-10 ${isDragging ? 'animate-bounce' : ''}`} />
            </div>
            
            <div>
              <h3 className="text-xl font-bold text-white mb-2">Upload Hazard Photo</h3>
              <p className="text-sm text-slate-400 font-medium max-w-xs mx-auto">
                Drag and drop your image here, or choose an option below.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center w-full mt-4">
              <label className="btn btn-secondary cursor-pointer hover:bg-slate-700 w-full sm:w-auto">
                <UploadCloud className="mr-2 h-5 w-5" />
                Upload Gallery
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/jpeg, image/png, image/webp" 
                  onChange={handleFileChange}
                />
              </label>
              
              {(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) ? (
                <label 
                  onClick={startCamera}
                  className="btn btn-primary shadow-[0_0_20px_rgba(59,130,246,0.3)] w-full sm:w-auto cursor-pointer"
                >
                  <Camera className="mr-2 h-5 w-5" />
                  Take Photo
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*" 
                    capture="environment" 
                    onChange={handleFileChange}
                  />
                </label>
              ) : (
                <button
                  type="button"
                  onClick={startCamera}
                  className="btn btn-primary shadow-[0_0_20px_rgba(59,130,246,0.3)] w-full sm:w-auto"
                >
                  <Camera className="mr-2 h-5 w-5" />
                  Use Camera
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;
