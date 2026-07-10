import axios from 'axios';
import { db } from '../utils/firestoreHelpers';
import { cellToLatLng } from 'h3-js';
import { GridMetadata } from '../types/metadata';

async function fetchElevation(lat: number, lng: number): Promise<number> {
  try {
    const resp = await axios.get(`https://api.open-elevation.com/api/v1/lookup?locations=${lat},${lng}`, { timeout: 5000 });
    return resp.data.results?.[0]?.elevation ?? 15;
  } catch {
    return 15;
  }
}

async function fetchDrainageClass(lat: number, lng: number): Promise<string> {
  const elev = await fetchElevation(lat, lng);
  if (elev < 10) return 'POOR';
  if (elev < 50) return 'MODERATE';
  return 'GOOD';
}

async function fetchProximityToWater(lat: number, lng: number): Promise<number> {
  try {
    const query = `[out:json];(way["waterway"](around:1000,${lat},${lng}););out count;`;
    const resp = await axios.get(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`, { timeout: 5000 });
    return resp.data.elements?.length > 0 ? 50 : 500;
  } catch {
    return 500;
  }
}

export async function getGridMetadata(h3Index: string): Promise<GridMetadata> {
  const docRef = db.collection('grid_metadata').doc(h3Index);
  const doc = await docRef.get();

  if (doc.exists) {
    const data = doc.data() as GridMetadata;
    const daysSinceUpdate = (Date.now() - data.lastUpdated.toMillis()) / (1000 * 60 * 60 * 24);
    if (daysSinceUpdate < 30) return data;
  }

  const [lat, lng] = cellToLatLng(h3Index);
  
  // Fetch elevation from Mapbox Terrain-RGB or OSM
  const elevation = await fetchElevation(lat, lng); 
  const drainageClass = await fetchDrainageClass(lat, lng);
  const proximityToWater = await fetchProximityToWater(lat, lng);

  // Scoring Algorithm
  let vulnerabilityScore = 0;
  if (elevation < 10) vulnerabilityScore += 0.4;
  else if (elevation < 50) vulnerabilityScore += 0.2;
  
  if (drainageClass === 'POOR' || drainageClass === 'VERY_POOR') vulnerabilityScore += 0.4;
  else if (drainageClass === 'MODERATE') vulnerabilityScore += 0.2;
  
  if (proximityToWater < 100) vulnerabilityScore += 0.2;

  const metadata: GridMetadata = {
    h3Index,
    elevation,
    drainageClass,
    proximityToWater,
    soilType: 'UNKNOWN', // Placeholder for future soil API
    vulnerabilityScore: Math.min(vulnerabilityScore, 1.0),
    lastUpdated: new Date()
  };

  await docRef.set(metadata);
  return metadata;
}
