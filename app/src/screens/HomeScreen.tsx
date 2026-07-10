import React from 'react';
import { View, ScrollView, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { PressureTrendCard } from '../components/home/PressureTrendCard';
import { WeatherSummaryCard } from '../components/home/WeatherSummaryCard';
import { AlertBanner } from '../components/home/AlertBanner';
import { ContributionCounter } from '../components/home/ContributionCounter';

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>BaroNet</Text>
          <Text style={styles.subtitle}>Hyperlocal Weather Intelligence</Text>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>Sensors Active</Text>
          </View>
        </View>

        {/* Alert Banner */}
        <AlertBanner />

        {/* PRIMARY: Weather Summary - Hero Card */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEmoji}>🌤️</Text>
          <Text style={styles.sectionTitle}>Current Weather</Text>
        </View>
        <WeatherSummaryCard />

        {/* SECONDARY: Barometer Pressure Trend */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEmoji}>📊</Text>
          <Text style={styles.sectionTitle}>Barometric Pressure</Text>
        </View>
        <PressureTrendCard />

        {/* TERTIARY: Contribution Tracker */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEmoji}>🏅</Text>
          <Text style={styles.sectionTitle}>Your Contributions</Text>
        </View>
        <ContributionCounter />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Data refreshes every 5 minutes (Hardware Batched)</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, paddingBottom: 32 },
  header: {
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  greeting: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
    marginRight: 6,
  },
  statusText: {
    color: colors.success,
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
  sectionEmoji: {
    fontSize: 18,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: 12,
  },
});
