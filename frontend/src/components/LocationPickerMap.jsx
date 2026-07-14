import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Check, X, Navigation } from 'lucide-react';

// Fix for default Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const LocationMarker = ({ position, setPosition }) => {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    },
  });

  return position ? (
    <Marker 
      position={position}
      draggable={true}
      eventHandlers={{
        dragend: (e) => {
          const marker = e.target;
          const pos = marker.getLatLng();
          setPosition([pos.lat, pos.lng]);
        },
      }}
    />
  ) : null;
};

const MapUpdater = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
};

const LocationPickerMap = ({ onConfirm, onCancel, initialPosition }) => {
  const [position, setPosition] = useState(initialPosition || null);
  const defaultCenter = [20.5937, 78.9629]; // India center

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/50 w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col overflow-hidden h-[80vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/50">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Navigation className="w-5 h-5 text-primary-400" />
              Pick Location on Map
            </h3>
            <p className="text-sm text-slate-400">Click or drag the marker to pinpoint the exact hazard location.</p>
          </div>
          <button onClick={onCancel} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Map Container */}
        <div className="flex-grow relative bg-slate-800">
          <MapContainer 
            center={position || defaultCenter} 
            zoom={position ? 15 : 5} 
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
            />
            {position && <MapUpdater center={position} />}
            <LocationMarker position={position} setPosition={setPosition} />
          </MapContainer>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-sm text-slate-300 font-mono bg-slate-950/50 px-4 py-2 rounded-lg border border-slate-800/50 flex-grow text-center sm:text-left">
            {position ? (
              <span>Lat: {position[0].toFixed(6)}, Lng: {position[1].toFixed(6)}</span>
            ) : (
              <span className="text-slate-500">No location selected</span>
            )}
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <button 
              onClick={onCancel}
              className="btn btn-secondary flex-1 sm:flex-none"
            >
              Cancel
            </button>
            <button 
              onClick={() => onConfirm(position)}
              disabled={!position}
              className="btn btn-primary flex-1 sm:flex-none shadow-[0_0_15px_rgba(59,130,246,0.3)]"
            >
              <Check className="w-4 h-4 mr-2" />
              Confirm Location
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LocationPickerMap;
