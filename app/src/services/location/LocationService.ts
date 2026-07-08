import * as Location from 'expo-location';
import { H3Converter } from './H3Converter';
import { H3Index } from '../../types/location';

export class LocationService {
  private static subscription: Location.LocationSubscription | null = null;

  static async initialize(): Promise<boolean> {
    const { status } = await Location.requestBackgroundPermissionsAsync();
    return status === 'granted';
  }

  static async startTracking(onH3Update: (h3: H3Index) => void) {
    this.subscription = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, timeInterval: 300000 }, // 5 mins
      (location) => {
        const h3 = H3Converter.convertToH3(location.coords.latitude, location.coords.longitude);
        onH3Update(h3);
        // Raw coordinates are NOT stored or persisted.
      }
    );
  }

  static stopTracking() {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
  }
}
