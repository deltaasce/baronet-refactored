import { db } from '../utils/firestoreHelpers';
import { cellToLatLng } from 'h3-js';
import { GridMetadata } from '../types/metadata';

// Mocks for external GIS API calls
async function fetchElevation(lat: number, lng: number): Promise<number> {
  return 15; // Mock elevation
}
async function fetchDrainageClass(lat: number, lng: number): Promise<string> {
  return 'POOR'; // Mock drainage class
}
async function fetchProximityToWater(lat: number, lng: number): Promise<number> {
  return 50; // Mock proximity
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
