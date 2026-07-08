import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePressureStore } from '../../store/usePressureStore';
import { useContributionStore } from '../../store/useContributionStore';
import * as Location from 'expo-location';
import { Barometer } from 'expo-sensors';
import firestore from '@react-native-firebase/firestore';

const SensorContext = createContext({});

export const SensorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const addBatch = usePressureStore((state) => state.addBatch);
  const incrementLocalLiveTicks = useContributionStore((state) => state.incrementLocalLiveTicks);
  const liteMode = useContributionStore((state) => state.liteMode);
  const monitoring = useContributionStore((state) => state.monitoring);

  useEffect(() => {
    (async () => {
      if (monitoring) {
        let { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
        if (fgStatus === 'granted') {
          await Location.requestBackgroundPermissionsAsync();
        }
      }
    })();
  }, [monitoring]);

  useEffect(() => {
    let subscription: any = null;

    if (!monitoring) return;
    
    const intervalMs = liteMode ? 60000 : 5000;

    (async () => {
      const isAvailable = await Barometer.isAvailableAsync();
      if (!isAvailable) {
        // Fallback for emulators without barometer
        subscription = setInterval(() => {
          const basePressure = 1013.25;
          const variation = Math.random() * 0.4 - 0.2;
          const pressure = basePressure + variation;
          const timestamp = Date.now();
          
          addBatch([{ pressure, timestamp }]);
          incrementLocalLiveTicks();
          
          firestore().collection('readings').add({ pressure, timestamp })
            .catch((err) => console.log('Firestore write failed:', err));
        }, intervalMs);
      } else {
        // Real hardware barometer
        Barometer.setUpdateInterval(intervalMs);
        subscription = Barometer.addListener(({ pressure }) => {
          const timestamp = Date.now();
          addBatch([{ pressure, timestamp }]);
          incrementLocalLiveTicks();
          
          firestore().collection('readings').add({ pressure, timestamp })
            .catch((err) => console.log('Firestore write failed:', err));
        });
      }
    })();

    return () => {
      if (subscription) {
        if (typeof subscription === 'number' || subscription instanceof NodeJS.Timeout) {
          clearInterval(subscription as number);
        } else {
          subscription.remove();
        }
      }
    };
  }, [addBatch, incrementLocalLiveTicks, liteMode, monitoring]);

  return (
    <SensorContext.Provider value={{}}>
      {children}
    </SensorContext.Provider>
  );
};

export const useSensors = () => useContext(SensorContext);
