import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

/**
 * PressureGradientLayer — visual representation of pressure gradient interpolation.
 * Currently used as a legend/status indicator within the map screen.
 * Actual gradient rendering is handled within the WebView-based StormMap.
 */
export const PressureGradientLayer = () => (
  <View style={styles.container}>
    <View style={styles.legendRow}>
      <View style={[styles.legendDot, { backgroundColor: '#3B82F6' }]} />
      <Text style={styles.legendLabel}>Stable</Text>
      <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
      <Text style={styles.legendLabel}>Dropping</Text>
      <View style={[styles.legendDot, { backgroundColor: '#F97316' }]} />
      <Text style={styles.legendLabel}>Alert</Text>
      <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
      <Text style={styles.legendLabel}>Severe</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    padding: 8,
    backgroundColor: 'rgba(15,23,42,0.85)',
    borderRadius: 8,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: 12,
    marginRight: 4,
  },
  legendLabel: {
    color: colors.textMuted,
    fontSize: 11,
  },
});
