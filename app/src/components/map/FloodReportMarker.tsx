import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

interface FloodReportMarkerProps {
  latitude: number;
  longitude: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  timestamp: number;
}

/**
 * FloodReportMarker — renders a flood report pin for the map.
 * Used within StormMap when user-submitted flood reports exist.
 */
export const FloodReportMarker: React.FC<FloodReportMarkerProps> = ({
  latitude,
  longitude,
  severity,
  timestamp,
}) => {
  const severityEmoji = severity === 'HIGH' ? '🔴' : severity === 'MEDIUM' ? '🟠' : '🟡';
  const timeAgo = Math.round((Date.now() - timestamp) / 60000);

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>{severityEmoji}</Text>
      <Text style={styles.label}>Flood Report</Text>
      <Text style={styles.time}>{timeAgo}m ago</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 4,
  },
  emoji: {
    fontSize: 20,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 10,
    fontWeight: '600',
  },
  time: {
    color: colors.textMuted,
    fontSize: 9,
  },
});
