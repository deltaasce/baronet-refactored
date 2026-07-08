import { PressureReading } from '../../types/pressure';

export class SensorBatchManager {
  private buffer: PressureReading[];
  private maxSize: number;
  private head: number;
  private count: number;

  constructor(maxSize = 720) {
    this.maxSize = maxSize;
    this.buffer = new Array(maxSize);
    this.head = 0;
    this.count = 0;
  }

  add(reading: PressureReading) {
    this.buffer[this.head] = reading;
    this.head = (this.head + 1) % this.maxSize;
    if (this.count < this.maxSize) {
      this.count++;
    }
  }

  addBatch(readings: PressureReading[]) {
    for (const r of readings) {
      this.add(r);
    }
  }

  getBatch(): PressureReading[] {
    const result: PressureReading[] = [];
    let idx = this.count === this.maxSize ? this.head : 0;
    
    for (let i = 0; i < this.count; i++) {
      result.push(this.buffer[idx]);
      idx = (idx + 1) % this.maxSize;
    }
    
    return result;
  }

  clear() {
    this.buffer = new Array(this.maxSize);
    this.head = 0;
    this.count = 0;
  }
}
