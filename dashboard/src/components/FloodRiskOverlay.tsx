// @ts-expect-error missing types
import { H3HexagonLayer } from '@deck.gl/geo-layers';

export function getFloodRiskLayer(data: any[], onHover: (info: any) => void) {
  return new H3HexagonLayer({
    id: 'flood-risk-layer',
    data,
    pickable: true,
    wireframe: false,
    filled: true,
    extruded: true,
    elevationScale: 20,
    getHexagon: (d: any) => d.h3Index,
    getFillColor: (d: any) => {
      // Logic for flood risk. Assume floodRiskScore is between 0 and 1. Or we use meanDelta and vulnerability?
      // "Red = imminent". Let's assume if there's a flood risk score or we simulate it.
      const risk = d.floodRiskScore ?? (d.meanDelta < -2 ? 0.9 : 0.1);
      if (risk > 0.8) return [239, 68, 68, 200]; // Red
      if (risk > 0.5) return [245, 158, 11, 200]; // Orange
      return [59, 130, 246, 100]; // Blue
    },
    getElevation: (d: any) => (d.floodRiskScore ?? Math.abs(d.meanDelta)) * 100,
    onHover
  });
}
