import { NativeModules, Platform } from 'react-native';
import { BarometerService } from '../barometer/BarometerService';

const { ForegroundServiceModule } = NativeModules;

export class ForegroundServiceManager {
  static async start(batchIntervalMs = 300000): Promise<void> {
    if (Platform.OS === 'android' && ForegroundServiceModule) {
      await ForegroundServiceModule.startService();
    }
    
    // Start barometer listener
    await BarometerService.start(batchIntervalMs);
  }

  static async stop(): Promise<void> {
    // Stop barometer listener
    await BarometerService.stop();
    
    if (Platform.OS === 'android' && ForegroundServiceModule) {
      await ForegroundServiceModule.stopService();
    }
  }
}
