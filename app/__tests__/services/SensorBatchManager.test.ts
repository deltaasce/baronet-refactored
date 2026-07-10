import { SensorBatchManager } from '../../src/services/barometer/SensorBatchManager';

describe('SensorBatchManager', () => {
  it('should maintain a circular buffer of correct size', () => {
    const manager = new SensorBatchManager(3);
    manager.add({ pressure: 1013.25, timestamp: 1000 });
    manager.add({ pressure: 1013.26, timestamp: 2000 });
    
    expect(manager.getBatch().length).toBe(2);
    
    manager.add({ pressure: 1013.27, timestamp: 3000 });
    manager.add({ pressure: 1013.28, timestamp: 4000 });
    
    const batch = manager.getBatch();
    expect(batch.length).toBe(3); // max size
    // It should contain the last 3 items: 1013.26, 1013.27, 1013.28
    expect(batch[0].pressure).toBe(1013.26);
    expect(batch[2].pressure).toBe(1013.28);
  });

  it('should add batch array correctly', () => {
    const manager = new SensorBatchManager(5);
    manager.addBatch([
      { pressure: 1000.0, timestamp: 1 },
      { pressure: 1000.1, timestamp: 2 }
    ]);
    expect(manager.getBatch().length).toBe(2);
  });
});
