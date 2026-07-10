import { apiClient } from './ApiClient';
import { DifferentialPrivacy } from '../privacy/DifferentialPrivacy';
import { DataAnonymizer } from '../privacy/DataAnonymizer';
import { ElevationFilter } from '../barometer/ElevationFilter';
import { PressureDeltaCalculator } from '../barometer/PressureDeltaCalculator';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePressureStore } from '../../store/usePressureStore';
import { UploadPayload, PressureReading } from '../../types/pressure';

const QUEUE_KEY = '@baronet_upload_queue';

export class DataUploader {
  static async processAndUpload(currentH3: string, readings: PressureReading[]) {
    if (!readings || readings.length === 0) return;

    // 1. Elevation Filter (Anti-False-Positive)
    const filterResult = ElevationFilter.checkBatch({ readings, deviceId: 'temp', h3Index: currentH3 });
    if (!filterResult.passes) return; // Drop batch entirely

    const delta = PressureDeltaCalculator.calculate(readings);
    usePressureStore.getState().updateDelta(delta);

    // 2. Apply Differential Privacy
    const noisedReadings = readings.map(r => ({
      p: DifferentialPrivacy.addNoise(r.pressure),
      t: r.timestamp
    }));

    // 3. Construct Exact API Contract Payload
    const deviceId = await DataAnonymizer.getAnonDeviceId();
    const payload: UploadPayload = {
      v: 1,
      deviceId: deviceId,
      h3: currentH3,
      ts: Date.now(),
      readings: noisedReadings,
      delta: delta,
      filtered: false,
      filterReason: null
    };

    await this.sendOrQueue(payload);
  }

  private static async sendOrQueue(payload: UploadPayload) {
    try {
      const response = await apiClient.post('/ingestPressure', payload);
      if (response.status === 200) {
        // Success, drain queue if we have connection
        await this.drainQueue(); 
      }
    } catch (error) {
      await this.enqueue(payload);
    }
  }

  private static async enqueue(payload: UploadPayload) {
    try {
      const queueStr = await AsyncStorage.getItem(QUEUE_KEY);
      const queue: UploadPayload[] = queueStr ? JSON.parse(queueStr) : [];
      if (queue.length < 100) { // Prevent storage bloat
        queue.push(payload);
        await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
      }
    } catch (e) {
      console.error('Failed to enqueue payload', e);
    }
  }

  static async drainQueue() {
    try {
      const queueStr = await AsyncStorage.getItem(QUEUE_KEY);
      if (!queueStr) return;
      
      const queue: UploadPayload[] = JSON.parse(queueStr);
      if (queue.length === 0) return;

      const successfulIndexes: number[] = [];
      for (let i = 0; i < queue.length; i++) {
        try {
          const response = await apiClient.post('/ingestPressure', queue[i]);
          if (response.status === 200) {
            successfulIndexes.push(i);
          }
        } catch (error) {
          // Network error or other failure, stop processing queue
          break;
        }
      }

      if (successfulIndexes.length > 0) {
        const remainingQueue = queue.filter((_, idx) => !successfulIndexes.includes(idx));
        await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remainingQueue));
      }
    } catch (e) {
      console.error('Failed to drain queue', e);
    }
  }
}
