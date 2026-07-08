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
    // Prevent divide by zero if checked immediately
    if (elapsedMs === 0) return 0;
    
    const elapsedHours = elapsedMs / (1000 * 60 * 60);
    const levelDrop = startLevel - currentLevel;
    
    // Normalize to 24h
    const dailyImpact = (levelDrop / elapsedHours) * 24;
    
    // Reset baseline every 24h
    if (elapsedHours >= 24) {
      await this.recordServiceStart();
    }

    return dailyImpact * 100; // Return as percentage (e.g., 2.5 for 2.5%)
  }
}
