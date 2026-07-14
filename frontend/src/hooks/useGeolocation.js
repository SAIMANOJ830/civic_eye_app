import { useState, useCallback } from 'react';

const useGeolocation = () => {
  const [location, setLocation] = useState({
    latitude: null,
    longitude: null,
    error: null,
    loading: false,
  });

  const getLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocation(prev => ({
        ...prev,
        error: 'Geolocation is not supported by your browser',
        loading: false
      }));
      return;
    }

    setLocation(prev => ({ ...prev, loading: true, error: null }));

    // DEBUGGING PROBE
    console.log("PROTOCOL:", window.location.protocol);
    console.log("SECURE CONTEXT:", window.isSecureContext);
    
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(result => {
        console.log("PERMISSIONS QUERY STATE:", result.state);
      });
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          error: null,
          loading: false,
        });
      },
      (error) => {
        console.log("Geolocation Error Code:", error.code);
        console.log("Geolocation Error Message:", error.message);
        
        // TEMPORARY DEBUG TOAST FOR MOBILE TESTING
        try {
          const debugInfo = `Protocol: ${window.location.protocol} | Secure: ${window.isSecureContext} | ErrCode: ${error.code} | Msg: ${error.message}`;
          // Using alert or a dynamic console for mobile visibility
          console.warn("MOBILE DEBUG:", debugInfo);
          // If we had toast imported, we could toast it. For now, alert works perfectly for debug.
          alert(debugInfo);
        } catch (e) {}

        let errorMessage = 'Failed to get location';
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location permission is blocked. Please allow location access in your browser settings.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Unable to determine your current location. Please check GPS and internet connectivity.";
            break;
          case error.TIMEOUT:
            errorMessage = "Location request timed out. Please try again.";
            break;
          default:
            errorMessage = "Unable to retrieve location.";
            break;
        }
        setLocation({
          latitude: null,
          longitude: null,
          error: errorMessage,
          loading: false,
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  return { ...location, getLocation };
};

export default useGeolocation;
