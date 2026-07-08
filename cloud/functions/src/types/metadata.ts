export interface GridMetadata {
  h3Index: string;
  elevation: number;
  drainageClass: string;
  proximityToWater: number;
  soilType: string;
  vulnerabilityScore: number;
  lastUpdated: any; // Firebase Timestamp or Date
}
