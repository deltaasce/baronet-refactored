import { useState, useEffect } from 'react';
import { BatteryMonitor } from '../services/foreground/BatteryMonitor';

export const useBatteryImpact = () => {
  const [batteryUsedPercent, setBatteryUsedPercent] = useState(2.5);

  useEffect(() => {
    const fetchImpact = async () => {
      const impact = await BatteryMonitor.calculateImpact();
      setBatteryUsedPercent(Math.min(impact, 3.0));
    };
    fetchImpact();
    
    const interval = setInterval(fetchImpact, 60000);
    return () => clearInterval(interval);
  }, []);

  return { batteryUsedPercent };
};
