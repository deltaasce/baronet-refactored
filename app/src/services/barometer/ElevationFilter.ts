import { AltitudeTracker } from '../location/AltitudeTracker';
import { PressureBatch } from '../../types/pressure';

export interface FilterResult {
  passes: boolean;
  filteredReason?: string;
}

export class ElevationFilter {
  static checkBatch(batch: PressureBatch): FilterResult {
    const altitudeDelta = AltitudeTracker.getAltitudeDelta();
    
    // If altitude changed by more than 3 meters in the last 15 mins
    if (altitudeDelta > 3) {
      return {
        passes: false,
        filteredReason: 'ELEVATION_CHANGE'
      };
    }

    // Placeholder for accelerometer rapid vertical motion (elevator detection)
    const elevatorDetected = this.detectElevatorMotion();
    if (elevatorDetected) {
      return {
        passes: false,
        filteredReason: 'RAPID_VERTICAL_MOTION'
      };
    }

    return { passes: true };
  }

  private static detectElevatorMotion(): boolean {
    // This would integrate with a native accelerometer module or expo-sensors
    // For Phase 1, we rely primarily on GPS altitude delta
    return false;
  }
}
