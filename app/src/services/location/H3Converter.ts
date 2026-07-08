import { latLngToCell } from 'h3-js';
import { H3Index } from '../../types/location';

export class H3Converter {
  // Resolution 9 = ~0.1 km2 hexagons (Optimal for neighborhood privacy)
  static convertToH3(lat: number, lng: number, resolution = 9): H3Index {
    if (!lat || !lng) throw new Error('Invalid coordinates');
    // h3-js returns a hex string representing the H3 index
    return latLngToCell(lat, lng, resolution) as H3Index;
  }
}
