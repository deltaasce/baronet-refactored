import React from 'react';
import { View, Text, Dimensions, StyleSheet } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { Card } from '../common/Card';
import { usePressureStore } from '../../store/usePressureStore';
import { colors } from '../../theme/colors';

export const PressureTrendCard = () => {
  const history = usePressureStore((state: any) => state.pressureHistory || []);
  const currentPressure = usePressureStore((state: any) => state.currentPressure);
  
  // Provide fallback data if history is empty
  const defaultData = [1013.2, 1013.3, 1013.1, 1013.0, 1012.8, 1012.9];
  const rawData = history.length > 0 ? history.map((r: any) => r.pressure) : defaultData;
  const chartData = rawData.slice(-10);
  const labels = chartData.map(() => '');

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Pressure Trend</Text>
        <Text style={styles.currentValue}>{currentPressure ? currentPressure.toFixed(1) : '1013.2'} hPa</Text>
      </View>
      <LineChart
        data={{
          labels,
          datasets: [{ data: chartData }]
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
  }
});
