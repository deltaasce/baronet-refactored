import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Card } from '../common/Card';
import { useWeatherStore } from '../../store/useWeatherStore';
import { colors } from '../../theme/colors';

/**
 * Displays current weather data from useWeatherStore.
 * Shows a loading/waiting state when no data has been fetched yet,
 * instead of hardcoded fake values.
 */
const getWeatherEmoji = (conditions: string): string => {
  const c = conditions.toLowerCase();
  if (c.includes('thunder') || c.includes('storm')) return '⛈️';
  if (c.includes('rain') || c.includes('drizzle')) return '🌧️';
  if (c.includes('snow')) return '🌨️';
  if (c.includes('cloud') || c.includes('overcast')) return '⛅';
  if (c.includes('clear') || c.includes('sunny')) return '☀️';
  if (c.includes('fog') || c.includes('mist') || c.includes('haze')) return '🌫️';
  return '🌤️';
};

export const WeatherSummaryCard = () => {
  const weather = useWeatherStore((state) => state.currentWeather);
  const isLoading = useWeatherStore((state) => state.isLoading);
  const error = useWeatherStore((state) => state.error);

  // Loading state — data not yet available
  if (isLoading || (!weather && !error)) {
    return (
      <Card style={styles.card}>
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.emptyTitle}>Fetching Weather…</Text>
          <Text style={styles.emptySubtitle}>Waiting for location & weather data</Text>
        </View>
      </Card>
    );
  }

  // Error state
  if (error && !weather) {
    return (
      <Card style={styles.card}>
        <View style={styles.emptyState}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.emptyTitle}>Weather Unavailable</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
        </View>
      </Card>
    );
  }

  // Real data from store
  const temp = weather!.temp;
  const conditions = weather!.conditions || 'Unknown';
  const humidity = weather!.humidity;
  const rainProb = weather!.rainProbability ?? 0;
  const windSpeed = weather!.windSpeed ?? 0;
  const visibility = weather!.visibility ?? 0;

  return (
    <Card style={styles.card}>
      {/* Big Temperature Hero */}
      <View style={styles.heroRow}>
        <View>
          <Text style={styles.tempBig}>{Math.round(temp)}°</Text>
          <Text style={styles.condition}>{conditions}</Text>
        </View>
        <View style={styles.weatherIcon}>
          <Text style={styles.iconEmoji}>{getWeatherEmoji(conditions)}</Text>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Weather Details Grid */}
      <View style={styles.detailsGrid}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>💧 Humidity</Text>
          <Text style={styles.detailValue}>{Math.round(humidity)}%</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>🌧️ Rain Prob</Text>
          <Text style={styles.detailValue}>{Math.round(rainProb)}%</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>💨 Wind</Text>
          <Text style={styles.detailValue}>{Math.round(windSpeed)} km/h</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>👁️ Visibility</Text>
          <Text style={styles.detailValue}>{Math.round(visibility / 1000)} km</Text>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginVertical: 4,
  },
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tempBig: {
    fontSize: 56,
    fontWeight: '200',
    color: colors.textPrimary,
    lineHeight: 62,
  },
  condition: {
    fontSize: 16,
    color: colors.textMuted,
    marginTop: 2,
  },
  weatherIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconEmoji: {
    fontSize: 36,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 16,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailItem: {
    width: '48%',
    marginBottom: 12,
  },
  detailLabel: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 2,
  },
  detailValue: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
  },
  emptySubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  errorIcon: {
    fontSize: 36,
    marginBottom: 4,
  },
});
