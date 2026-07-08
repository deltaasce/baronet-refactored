import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '../common/Card';
import { colors } from '../../theme/colors';

export const WeatherSummaryCard = () => {
  return (
    <Card style={styles.card}>
      {/* Big Temperature Hero */}
      <View style={styles.heroRow}>
        <View>
          <Text style={styles.tempBig}>24°</Text>
          <Text style={styles.condition}>Partly Cloudy</Text>
        </View>
        <View style={styles.weatherIcon}>
          <Text style={styles.iconEmoji}>⛅</Text>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Weather Details Grid */}
      <View style={styles.detailsGrid}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>💧 Humidity</Text>
          <Text style={styles.detailValue}>78%</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>🌧️ Rain Prob</Text>
          <Text style={styles.detailValue}>45%</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>💨 Wind</Text>
          <Text style={styles.detailValue}>12 km/h</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>👁️ Visibility</Text>
          <Text style={styles.detailValue}>8 km</Text>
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
});
