import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useContributionStore } from '../store/useContributionStore';
import { colors } from '../theme/colors';

const TIERS = [
  { name: 'Observer', icon: '🌱', minReadings: 0, color: '#94A3B8' },
  { name: 'Contributor', icon: '🌤️', minReadings: 500, color: '#3B82F6' },
  { name: 'Weather Watcher', icon: '⛅', minReadings: 2000, color: '#8B5CF6' },
  { name: 'Storm Tracker', icon: '🌩️', minReadings: 5000, color: '#F59E0B' },
  { name: 'Weather Guardian', icon: '🛡️', minReadings: 10000, color: '#10B981' },
  { name: 'BaroNet Legend', icon: '👑', minReadings: 50000, color: '#EF4444' },
];

function getCurrentTier(readings: number) {
  let current = TIERS[0];
  for (const tier of TIERS) {
    if (readings >= tier.minReadings) current = tier;
  }
  return current;
}

function getNextTier(readings: number) {
  for (const tier of TIERS) {
    if (readings < tier.minReadings) return tier;
  }
  return null;
}

export default function ContributionScreen() {
  const totalReadings = useContributionStore((state) => state.totalReadings);
  const localLiveTicks = useContributionStore((state) => state.localLiveTicks);
  const todayReadings = useContributionStore((state) => state.todayReadings);
  const liveTotal = totalReadings + localLiveTicks;
  const currentTier = getCurrentTier(liveTotal);
  const nextTier = getNextTier(liveTotal);
  const progress = nextTier
    ? (liveTotal - currentTier.minReadings) / (nextTier.minReadings - currentTier.minReadings)
    : 1;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Your Contributions</Text>

        {/* Current Tier Hero */}
        <View style={[styles.heroCard, { borderColor: currentTier.color }]}>
          <Text style={styles.heroIcon}>{currentTier.icon}</Text>
          <Text style={[styles.heroTierName, { color: currentTier.color }]}>{currentTier.name}</Text>
          <Text style={styles.heroReadings}>{liveTotal.toLocaleString()} readings</Text>
          {nextTier && (
            <View style={styles.progressSection}>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: currentTier.color }]} />
              </View>
              <Text style={styles.progressText}>
                {nextTier.minReadings - liveTotal} more to {nextTier.name} {nextTier.icon}
              </Text>
            </View>
          )}
          {!nextTier && (
            <Text style={styles.maxTierText}>🏆 Maximum tier reached!</Text>
          )}
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{todayReadings + localLiveTicks}</Text>
            <Text style={styles.statLabel}>Today</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{liveTotal.toLocaleString()}</Text>
            <Text style={styles.statLabel}>All Time</Text>
          </View>
        </View>

        {/* All Tiers */}
        <Text style={styles.tiersHeader}>All Tiers</Text>
        {TIERS.map((tier, index) => {
          const isCurrentTier = tier.name === currentTier.name;
          const isUnlocked = liveTotal >= tier.minReadings;
          return (
            <View key={tier.name} style={[
              styles.tierRow,
              isCurrentTier && styles.tierRowActive,
              isCurrentTier && { borderColor: tier.color },
            ]}>
              <Text style={[styles.tierIcon, !isUnlocked && styles.tierLocked]}>{tier.icon}</Text>
              <View style={styles.tierInfo}>
                <Text style={[
                  styles.tierName,
                  isCurrentTier && { color: tier.color, fontWeight: '800' },
                  !isUnlocked && styles.tierLockedText,
                ]}>
                  {tier.name} {isCurrentTier ? '← YOU' : ''}
                </Text>
                <Text style={styles.tierReq}>{tier.minReadings.toLocaleString()} readings</Text>
              </View>
              <Text style={styles.tierCheck}>{isUnlocked ? '✅' : '🔒'}</Text>
            </View>
          );
        })}

        <View style={styles.footer}>
          <Text style={styles.footerText}>Contributions update in real-time as your sensors collect data.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, marginBottom: 20 },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    marginBottom: 16,
  },
  heroIcon: { fontSize: 48, marginBottom: 8 },
  heroTierName: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  heroReadings: { fontSize: 16, color: colors.textMuted, marginBottom: 16 },
  progressSection: { width: '100%' },
  progressBarBg: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: 8,
    borderRadius: 4,
  },
  progressText: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  maxTierText: {
    color: colors.yellow,
    fontSize: 14,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primary,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  tiersHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tierRowActive: {
    borderWidth: 2,
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
  },
  tierIcon: { fontSize: 24, marginRight: 12 },
  tierLocked: { opacity: 0.4 },
  tierInfo: { flex: 1 },
  tierName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  tierLockedText: { color: colors.textMuted, opacity: 0.5 },
  tierReq: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  tierCheck: { fontSize: 18 },
  footer: {
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
});
