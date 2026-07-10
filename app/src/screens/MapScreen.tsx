import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StormMap } from '../components/map/StormMap';
import { PressureGradientLayer } from '../components/map/PressureGradientLayer';
import { usePressureStore } from '../store/usePressureStore';
import { colors } from '../theme/colors';

export default function MapScreen() {
  const readingsCount = usePressureStore((state) => state.readingsCount);
  const isMonitoring = usePressureStore((state) => state.isMonitoring);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Neighborhood Storm Map</Text>
        <Text style={styles.subtitle}>
          {readingsCount > 0
            ? `${readingsCount} readings collected`
            : isMonitoring
              ? 'Collecting data…'
              : 'Start monitoring to contribute'}
        </Text>
      </View>
      <StormMap />
      <View style={styles.legendContainer}>
        <PressureGradientLayer />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 16, backgroundColor: colors.surface },
  title: { fontSize: 18, fontWeight: 'bold', color: colors.text },
  subtitle: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  legendContainer: {
    position: 'absolute',
    bottom: 80,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
});
