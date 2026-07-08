import React, { useMemo } from 'react';
import { Polygon } from 'react-native-maps';
import { usePressureStore } from '../../store/usePressureStore';
import { cellToBoundary } from 'h3-js';
import { colors } from '../../theme/colors';

interface HexGridOverlayProps {
  mapRegion: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
}

const getTierColor = (meanDelta: number) => {
  if (meanDelta <= -3.0) return colors.redGlow || 'rgba(239, 68, 68, 0.4)';
  if (meanDelta <= -1.0) return colors.orange ? colors.orange + '80' : 'rgba(249, 115, 22, 0.5)';
  if (meanDelta < 0) return colors.yellow ? colors.yellow + '80' : 'rgba(245, 158, 11, 0.5)';
  return colors.accent ? colors.accent + '40' : 'rgba(59, 130, 246, 0.25)';
};

export const HexGridOverlay: React.FC<HexGridOverlayProps> = React.memo(({ mapRegion }) => {
  // Use empty array fallback for aggregations just in case store returns undefined
  const aggregations = usePressureStore(state => state.aggregations) || [];
  
  // 1. Viewport Culling: Only process hexes that intersect the current camera bounds
  const visibleHexes = useMemo(() => {
    if (!aggregations || aggregations.length === 0) return [];
    const { latitude, longitude, latitudeDelta, longitudeDelta } = mapRegion;
    const minLat = latitude - latitudeDelta / 2;
    const maxLat = latitude + latitudeDelta / 2;
    const minLng = longitude - longitudeDelta / 2;
    const maxLng = longitude + longitudeDelta / 2;

    return aggregations.filter((agg: any) => {
      try {
        const boundary = cellToBoundary(agg.h3Index);
        const lat = boundary[0][0]; // Approximate center check using first vertex
        const lng = boundary[0][1];
        return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
      } catch(e) {
        return false;
      }
    });
  }, [aggregations, mapRegion]);

  // 2. Level of Detail (LOD): If zoomed out (high delta), adjust stroke to reduce rendering load
  const isZoomedOut = mapRegion.latitudeDelta > 0.5; 

  // 3. Memoize Polygon Coordinates
  const polygons = useMemo(() => {
    return visibleHexes.map((agg: any) => {
      const boundary = cellToBoundary(agg.h3Index);
      const coordinates = boundary.map(([lat, lng]) => ({ latitude: lat, longitude: lng }));
      
      return {
        key: agg.id || agg.h3Index,
        coordinates,
        fillColor: getTierColor(agg.meanDelta), // Maps delta to Yellow/Orange/Red
        strokeColor: 'rgba(255,255,255,0.2)',
        strokeWidth: isZoomedOut ? 0 : 1, // Remove stroke when zoomed out to boost perf
      };
    });
  }, [visibleHexes, isZoomedOut]);

  return (
    <>
      {polygons.map((poly: any) => (
        <Polygon key={poly.key} coordinates={poly.coordinates} fillColor={poly.fillColor} strokeColor={poly.strokeColor} strokeWidth={poly.strokeWidth} />
      ))}
    </>
  );
});
