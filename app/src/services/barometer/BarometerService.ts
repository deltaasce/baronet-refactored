import { NativeModules, DeviceEventEmitter, EmitterSubscription } from 'react-native';
import { PressureReading } from '../../types/pressure';

const { BarometerModule } = NativeModules;

class BarometerServiceImpl {
  private subscription: EmitterSubscription | null = null;
  private isInitialized = false;
  private batchCallback: ((readings: PressureReading[]) => void) | null = null;

  async initialize(): Promise<boolean> {
    if (!BarometerModule) {
      console.log('BarometerModule not available (no native module)');
      return false;
    }
    try {
      this.isInitialized = await BarometerModule.isAvailable();
      return this.isInitialized;
    } catch (error) {
      console.error('BarometerModule init error:', error);
      this.isInitialized = false;
      return false;
    }
  }

  async start(batchIntervalMs = 300000): Promise<void> {
    if (!this.isInitialized) {
      const available = await this.initialize();
      if (!available) throw new Error('Barometer not available');
    }

    await BarometerModule.startListening(batchIntervalMs);

    if (!this.subscription) {
      this.subscription = DeviceEventEmitter.addListener(
        'onBarometerBatch',
        (event: { readings: PressureReading[] }) => {
          if (this.batchCallback && event.readings && event.readings.length > 0) {
            this.batchCallback(event.readings);
          }
        }
      );
    }
  }

  async stop(): Promise<void> {
    if (BarometerModule) {
      await BarometerModule.stopListening();
    }
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
  }

  onBatch(callback: (readings: PressureReading[]) => void): void {
    this.batchCallback = callback;
  }
}

export const BarometerService = new BarometerServiceImpl();
