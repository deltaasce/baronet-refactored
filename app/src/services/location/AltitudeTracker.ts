import * as Location from 'expo-location';

export interface AltitudeReading {
  altitude: number;
  timestamp: number;
}

class AltitudeTrackerImpl {
  private readings: AltitudeReading[] = [];
  private subscription: Location.LocationSubscription | null = null;
  private isTracking = false;

  async startTracking() {
    if (this.isTracking) return;

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.warn('Permission to access location was denied');
      return;
    }

    this.isTracking = true;
    this.subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 60000, // Update every minute
        distanceInterval: 10,
      },
      (location) => {
        if (location.coords.altitude !== null) {
          this.addReading({
            altitude: location.coords.altitude,
            timestamp: location.timestamp,
          });
        }
      }
    );
  }

  stopTracking() {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
    this.isTracking = false;
  }

  private addReading(reading: AltitudeReading) {
    this.readings.push(reading);
    
    // Maintain only the last 15 minutes of readings
    const fifteenMinsAgo = Date.now() - 15 * 60 * 1000;
    this.readings = this.readings.filter(r => r.timestamp >= fifteenMinsAgo);
  }

  getAltitudeDelta(): number {
    if (this.readings.length < 2) return 0;
    
    const sorted = [...this.readings].sort((a, b) => a.timestamp - b.timestamp);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    
    return Math.abs(last.altitude - first.altitude);
  }

  getReadings() {
    return this.readings;
  }
}

export const AltitudeTracker = new AltitudeTrackerImpl();
