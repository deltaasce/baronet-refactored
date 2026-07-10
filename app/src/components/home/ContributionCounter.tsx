import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '../common/Card';
import { useContributionStore } from '../../store/useContributionStore';
import { usePressureStore } from '../../store/usePressureStore';
import { useBatteryImpact } from '../../hooks/useBatteryImpact';
import { colors } from '../../theme/colors';

/**
 * Shows contribution stats AND real battery impact from BatteryMonitor.
 */
export const ContributionCounter = () => {
  const totalReadings = useContributionStore((state) => state.totalReadings);
  const localLiveTicks = useContributionStore((state) => state.localLiveTicks);
  const todayReadings = useContributionStore((state) => state.todayReadings);
  const liveTotal = totalReadings + localLiveTicks;
  const todayTotal = todayReadings + localLiveTicks;
  const { batteryUsedPercent } = useBatteryImpact();

  // Show "Measuring..." for the first 15 mins to avoid 0%
  const batteryDisplay = batteryUsedPercent > 0
    ? `${batteryUsedPercent.toFixed(1)}% daily`
    : 'Measuring…';

  const batteryColor = batteryUsedPercent > 3
    ? colors.orange
    : batteryUsedPercent > 0
      ? colors.success
      : colors.textMuted;

  return (
    <Card>
      <Text style={styles.title}>Your Contributions</Text>
      <Text style={styles.count}>{liveTotal.toLocaleString()} readings</Text>
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Today</Text>
          <Text style={styles.statValue}>{todayTotal}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Battery Impact</Text>
          <Text style={[styles.statValue, { color: batteryColor }]}>
            {batteryDisplay}
          </Text>
        </View>
      </View>
      <Text style={styles.text}>You are actively keeping your community safe.</Text>
    </Card>
  );
};

const styles = StyleSheet.create({
  title: { color: colors.textMuted, fontSize: 14 },
  count: { color: colors.primary, fontSize: 24, fontWeight: 'bold', marginVertical: 4 },
  text: { color: colors.text, fontSize: 12, marginTop: 8 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  statItem: {
    flex: 1,
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 11,
    marginBottom: 2,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
});
