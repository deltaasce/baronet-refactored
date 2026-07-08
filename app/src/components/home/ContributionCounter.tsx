import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { Card } from '../common/Card';
import { useContributionStore } from '../../store/useContributionStore';
import { colors } from '../../theme/colors';

export const ContributionCounter = () => {
  const totalReadings = useContributionStore((state) => state.totalReadings);
  const localLiveTicks = useContributionStore((state) => state.localLiveTicks);
  return (
    <Card>
      <Text style={styles.title}>Your Contributions</Text>
      <Text style={styles.count}>{totalReadings + localLiveTicks} readings</Text>
      <Text style={styles.text}>You are actively keeping your community safe.</Text>
    </Card>
  );
};
const styles = StyleSheet.create({
  title: { color: colors.textMuted, fontSize: 14 },
  count: { color: colors.primary, fontSize: 24, fontWeight: 'bold', marginVertical: 4 },
  text: { color: colors.text, fontSize: 12 }
});
