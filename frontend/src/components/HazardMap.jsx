import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default Leaflet icons missing in standard Vite/React builds
import L from 'leaflet';
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const getSeverityColor = (severity) => {
  switch (severity) {
    case 'high': return '#f43f5e'; // rose-500
    case 'medium': return '#f59e0b'; // amber-500
    case 'low': return '#10b981'; // emerald-500
    default: return '#3b82f6'; // primary-500
  }
};

function ChangeMapView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

const HazardMap = ({ points = [], center = [20.5937, 78.9629], zoom = 5, onOpenDetails }) => {
  return (
    <div className="h-full w-full rounded-xl overflow-hidden border border-slate-800">
      <MapContainer 
        center={points.length > 0 ? [points[0].latitude, points[0].longitude] : center} 
        zoom={points.length > 0 ? 12 : zoom} 
        style={{ height: '100%', width: '100%', backgroundColor: '#0f172a' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        <ChangeMapView 
          center={points.length > 0 ? [points[0].latitude, points[0].longitude] : center} 
          zoom={points.length > 0 ? 12 : zoom} 
        />
        
        {points.map((point, idx) => (
          <CircleMarker
            key={idx}
            center={[point.latitude, point.longitude]}
            radius={8 + (point.report_count * 2)}
            pathOptions={{
              color: getSeverityColor(point.severity),
              fillColor: getSeverityColor(point.severity),
              fillOpacity: 0.6,
              weight: 2
            }}
          >
            <Popup className="glass-popup custom-leaflet-popup min-w-[250px]">
              <div className="p-0">
                {point.image_url && (
                  <div className="w-full h-32 overflow-hidden rounded-t-lg mb-2 relative">
                    <img src={point.image_url.startsWith('http') ? point.image_url : `${point.image_url}`} alt="Hazard" className="w-full h-full object-cover" />
                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-bold text-white shadow-sm uppercase bg-opacity-90" style={{ backgroundColor: getSeverityColor(point.severity) }}>
                      {point.severity}
                    </div>
                  </div>
                )}
                <div className="px-3 pb-3">
                  <h4 className="font-bold text-slate-800 text-sm mb-1 truncate">{point.title || point.hazard_type.replace('_', ' ')}</h4>
                  
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-slate-600 font-medium capitalize">{point.hazard_type.replace('_', ' ')}</span>
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-semibold rounded-full uppercase border border-slate-200">
                      {point.status || 'Unknown'}
                    </span>
                  </div>
                  
                  {point.department_name && (
                    <div className="text-xs text-slate-500 mb-3 truncate">
                      <span className="font-semibold text-slate-600">Assigned:</span> {point.department_name}
                    </div>
                  )}

                  <button 
                    onClick={() => onOpenDetails && onOpenDetails(point.id)}
                    className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-md transition-colors"
                  >
                    Open Details
                  </button>
                </div>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
};

export default HazardMap;
