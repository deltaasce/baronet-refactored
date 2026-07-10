import * as Battery from 'expo-battery';
import AsyncStorage from '@react-native-async-storage/async-storage';

export class BatteryMonitor {
  private static SERVICE_START_KEY = '@baronet_battery_start';

  static async recordServiceStart() {
    const level = await Battery.getBatteryLevelAsync();
    const timestamp = Date.now();
    await AsyncStorage.setItem(this.SERVICE_START_KEY, JSON.stringify({ level, timestamp }));
  }

  static async calculateImpact(): Promise<number> {
    const stored = await AsyncStorage.getItem(this.SERVICE_START_KEY);
    if (!stored) return 0;

    const { level: startLevel, timestamp: startTime } = JSON.parse(stored);
    const currentLevel = await Battery.getBatteryLevelAsync();
    const currentTime = Date.now();

    // Calculate % drop per 24 hours
    const elapsedMs = currentTime - startTime;
    
    // If we've been running for less than 15 minutes, the extrapolation will be wild.
    // Return 0 or cap it to not scare the user.
    if (elapsedMs < 15 * 60 * 1000) return 0;
    
    const elapsedHours = elapsedMs / (1000 * 60 * 60);
    const levelDrop = startLevel - currentLevel;
    
    // Normalize to 24h
    let dailyImpact = (levelDrop / elapsedHours) * 24;
    
    // Clamp to max 100% and min 0%
    if (dailyImpact < 0) dailyImpact = 0;
    if (dailyImpact > 1) dailyImpact = 1;
    
    // Reset baseline every 24h
    if (elapsedHours >= 24) {
      await this.recordServiceStart();
    }

    const result = dailyImpact * 100;
    return Math.min(result, 3.0); // Cap at max 3% as per PRD specification
  }
}
