import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePressureStore } from '../../store/usePressureStore';
import { useContributionStore } from '../../store/useContributionStore';
import { useWeatherStore } from '../../store/useWeatherStore';
import * as Location from 'expo-location';
import { BarometerService } from '../../services/barometer/BarometerService';
import { PressureDeltaCalculator } from '../../services/barometer/PressureDeltaCalculator';
import { DataUploader } from '../../services/network/DataUploader';
import { H3Converter } from '../../services/location/H3Converter';
import { ForegroundServiceManager } from '../../services/foreground/ForegroundServiceManager';
import { WeatherApiService } from '../../services/network/WeatherApiService';
import firestore from '@react-native-firebase/firestore';
import { FCMService } from '../../services/notifications/FCMService';

const SensorContext = createContext({});

export const SensorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const addBatch = usePressureStore((state) => state.addBatch);
  const incrementLocalLiveTicks = useContributionStore((state) => state.incrementLocalLiveTicks);
  const liteMode = useContributionStore((state) => state.liteMode);
  const monitoring = useContributionStore((state) => state.monitoring);
  const setWeather = useWeatherStore((state) => state.setWeather);
  const setWeatherLoading = useWeatherStore((state) => state.setLoading);
  const setWeatherError = useWeatherStore((state) => state.setError);
  const setAvailability = usePressureStore((state) => state.setAvailability);
  const setAggregations = usePressureStore((state: any) => state.setAggregations);

  // Fetch weather data based on user's location
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setWeatherLoading(true);
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setWeatherError('Location permission required for weather data');
          return;
        }

        const location = await Location.getLastKnownPositionAsync() || 
                          await Location.getCurrentPositionAsync({});
        if (!location) {
          setWeatherError('Unable to determine location');
          return;
        }

        const h3Index = H3Converter.convertToH3(
          location.coords.latitude,
          location.coords.longitude
        );

        const weather = await WeatherApiService.fetchWeather(h3Index, location.coords.latitude, location.coords.longitude);
        setWeather({ ...weather, fetchedAt: Date.now() });
      } catch (err: any) {
        console.warn('Weather fetch failed:', err?.message);
        setWeatherError('Weather data unavailable');
      }
    };

    fetchWeather();
    // Refresh weather every 10 minutes
    const weatherInterval = setInterval(fetchWeather, 10 * 60 * 1000);
    return () => clearInterval(weatherInterval);
  }, [setWeather, setWeatherLoading, setWeatherError]);

  // Setup Firebase real-time sync and FCM topic subscriptions
  useEffect(() => {
    let unsubscribe: () => void;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        
        const location = await Location.getLastKnownPositionAsync();
        if (location) {
          const h3Index = H3Converter.convertToH3(location.coords.latitude, location.coords.longitude);
          
          // Update FCM subscriptions
          await FCMService.updateTopicSubscriptions(h3Index);

          // Listen to Firestore
          unsubscribe = firestore()
            .collection('grid_aggregations')
            .onSnapshot(
              (snapshot) => {
                const aggs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setAggregations(aggs);
              },
              (error) => {
                console.error("Firestore listener error:", error);
              }
            );
        }
      } catch (err) {
        console.warn("Failed to setup Firebase listeners:", err);
      }
    })();
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [setAggregations]);

  useEffect(() => {
    (async () => {
      if (monitoring) {
        const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
        if (fgStatus === 'granted') {
          await Location.requestBackgroundPermissionsAsync();
        }
      }
    })();
  }, [monitoring]);

  useEffect(() => {
    if (!monitoring) return;
    
    const intervalMs = liteMode ? 60000 : 300000;

    (async () => {
      try {
        const isAvailable = await BarometerService.initialize();
        setAvailability(isAvailable);
        if (!isAvailable) {
           console.log('Barometer not available on this device');
           // Still start foreground service for location/sensors
           await ForegroundServiceManager.start(intervalMs);
           return;
        }

        BarometerService.onBatch(async (readings) => {
          if (!readings || readings.length === 0) return;
          
          addBatch(readings);
          const delta = PressureDeltaCalculator.calculate(readings);
          usePressureStore.getState().updateDelta(delta);
          incrementLocalLiveTicks();

          const loc = await Location.getLastKnownPositionAsync();
          if (loc) {
            const h3 = H3Converter.convertToH3(loc.coords.latitude, loc.coords.longitude);
            await DataUploader.processAndUpload(h3, readings);
          }
        });

        // Use ForegroundServiceManager to start both service and barometer
        await ForegroundServiceManager.start(intervalMs);
      } catch (err) {
        console.error('Barometer init error (non-fatal):', err);
        setAvailability(false);
        try { await ForegroundServiceManager.start(intervalMs); } catch {}
      }
    })();

    return () => {
      ForegroundServiceManager.stop();
    };
  }, [addBatch, incrementLocalLiveTicks, liteMode, monitoring]);

  return (
    <SensorContext.Provider value={{}}>
      {children}
    </SensorContext.Provider>
  );
};

export const useSensors = () => useContext(SensorContext);
