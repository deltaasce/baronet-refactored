import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import { cellToLatLng } from 'h3-js';

export function getPressureHeatmapLayer(data: any[]) {
  return new HeatmapLayer({
    id: 'pressure-heatmap',
    data,
    pickable: false,
    getPosition: (d: any) => {
      if (d.coordinates) return d.coordinates;
      if (d.h3Index) {
        const [lat, lng] = cellToLatLng(d.h3Index);
        return [lng, lat]; // deck.gl needs [longitude, latitude]
      }
      return [0, 0];
    },
    getWeight: (d: any) => Math.abs(d.meanDelta),
    radiusPixels: 60,
    intensity: 1,
    threshold: 0.1
  });
}
