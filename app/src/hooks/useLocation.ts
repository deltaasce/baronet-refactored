import { useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { H3Converter } from '../services/location/H3Converter';

export const useLocation = () => {
  const [h3Index, setH3Index] = useState<string | null>(null);
  const [altitude, setAltitude] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setError('Permission denied'); return; }
      const loc = await Location.getLastKnownPositionAsync() || await Location.getCurrentPositionAsync({});
      if (loc && !cancelled) {
        setH3Index(H3Converter.convertToH3(loc.coords.latitude, loc.coords.longitude));
        setAltitude(loc.coords.altitude ?? null);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return { h3Index: h3Index || '89283082837ffff', altitude: altitude || 0, error };
};
