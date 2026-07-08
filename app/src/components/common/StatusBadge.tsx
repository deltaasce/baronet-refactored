import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => (
  <View style={[styles.badge, { backgroundColor: status === 'STABLE' ? colors.success : colors.orange }]}>
    <Text style={styles.text}>{status}</Text>
  </View>
);

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  text: { color: colors.text, fontSize: 12, fontWeight: 'bold' }
});
