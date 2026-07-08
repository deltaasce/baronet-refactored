import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './navigation/RootNavigator';
import { ThemeProvider } from './providers/ThemeProvider';
import { SensorProvider } from './providers/SensorProvider';
import { AuthProvider } from './providers/AuthProvider';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <SensorProvider>
            <RootNavigator />
          </SensorProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
