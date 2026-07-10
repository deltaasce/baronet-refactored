import React, { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './navigation/RootNavigator';
import { ThemeProvider } from './providers/ThemeProvider';
import { SensorProvider } from './providers/SensorProvider';
import { AuthProvider } from './providers/AuthProvider';
import { FCMService } from '../services/notifications/FCMService';
import { AlertManager } from '../services/notifications/AlertManager';
import { BatteryMonitor } from '../services/foreground/BatteryMonitor';
import { PressurePulseOverlay } from '../components/alerts/PressurePulseOverlay';
import { useAlertStore } from '../store/useAlertStore';

/**
 * Root App component.
 * - Initializes FCM push notification listeners
 * - Records battery baseline for impact measurement
 * - Renders PressurePulseOverlay for RED tier full-screen alerts
 */
function AppContent() {
  const activeRedAlert = useAlertStore((state) => state.activeRedAlert);
  const setActiveRedAlert = useAlertStore((state) => state.setActiveRedAlert);

  return (
    <>
      <RootNavigator />
      <PressurePulseOverlay
        visible={activeRedAlert !== null}
        onClose={() => setActiveRedAlert(null)}
      />
    </>
  );
}

export default function App() {
  useEffect(() => {
    // Initialize FCM for push notifications (connects to AlertManager for tier routing)
    FCMService.initialize();
    // Record initial battery level for impact tracking
    BatteryMonitor.recordServiceStart();
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <SensorProvider>
            <AppContent />
          </SensorProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
