import React from 'react';
import { View, Text, Dimensions, StyleSheet, ActivityIndicator } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { Card } from '../common/Card';
import { usePressureStore } from '../../store/usePressureStore';
import { colors } from '../../theme/colors';

/**
 * Displays real barometric pressure trend from the Zustand store.
 * Shows a proper waiting/empty state when no sensor data has been collected yet,
 * instead of falling back to fake static data.
 */
export const PressureTrendCard = () => {
  const history = usePressureStore((state: any) => state.pressureHistory || []);
  const currentPressure = usePressureStore((state: any) => state.currentPressure);
  const isBarometerAvailable = usePressureStore((state: any) => state.isBarometerAvailable);
  const isMonitoring = usePressureStore((state: any) => state.isMonitoring);

  // Empty state — no real sensor data yet
  if (history.length === 0) {
    return (
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>Pressure Trend</Text>
          <Text style={styles.currentValue}>
            {currentPressure ? currentPressure.toFixed(1) + ' hPa' : '— hPa'}
          </Text>
        </View>
        <View style={styles.emptyState}>
          {!isBarometerAvailable && !isMonitoring ? (
            <>
              <Text style={styles.emptyIcon}>📡</Text>
              <Text style={styles.emptyTitle}>No Barometer Detected</Text>
              <Text style={styles.emptySubtitle}>
                This device is in Receiver mode — pressure data from the network will appear here.
              </Text>
            </>
          ) : (
            <>
              <ActivityIndicator size="small" color={colors.accent} />
              <Text style={styles.emptyTitle}>Collecting Readings…</Text>
              <Text style={styles.emptySubtitle}>
                Barometer data will appear here once sensor batches are received.
              </Text>
            </>
          )}
        </View>
      </Card>
    );
  }

  // Real data from sensor store
  const rawData = history.map((r: any) => r.pressure);
  const chartData = rawData.slice(-10);
  const labels = chartData.map(() => '');

  const minVal = Math.min(...chartData);
  const maxVal = Math.max(...chartData);
  const datasets: any[] = [{ data: chartData }];
  if (chartData.length > 0 && maxVal - minVal < 1.0) {
    const mid = (maxVal + minVal) / 2;
    datasets.push({
      data: [mid - 0.5, mid + 0.5],
      color: () => 'transparent',
      strokeWidth: 0,
      withDots: false,
    });
  }

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Pressure Trend</Text>
        <Text style={styles.currentValue}>
          {currentPressure ? currentPressure.toFixed(1) : chartData[chartData.length - 1]?.toFixed(1)} hPa
        </Text>
      </View>
      <LineChart
        data={{
          labels,
          datasets
        }}
        width={Dimensions.get('window').width - 64}
        height={220}
        chartConfig={{
          backgroundColor: colors.surfaceTransparent,
          backgroundGradientFrom: colors.surface,
          backgroundGradientTo: colors.surface,
          backgroundGradientFromOpacity: 0,
          backgroundGradientToOpacity: 0,
          decimalPlaces: 1,
          color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
          labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`,
          propsForDots: {
            r: "4",
            strokeWidth: "2",
            stroke: colors.accent
          }
        }}
        bezier
        style={styles.chart}
      />
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
  },
  currentValue: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: 'bold',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
  },
  emptySubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});
