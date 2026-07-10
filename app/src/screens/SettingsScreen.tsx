import React from 'react';
import { View, Text, StyleSheet, Switch, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { useContributionStore } from '../store/useContributionStore';
import { usePressureStore } from '../store/usePressureStore';
import { useBatteryImpact } from '../hooks/useBatteryImpact';

export default function SettingsScreen() {
  const monitoring = useContributionStore(state => state.monitoring);
  const setMonitoring = useContributionStore(state => state.setMonitoring);
  const liteMode = useContributionStore(state => state.liteMode);
  const setLiteMode = useContributionStore(state => state.setLiteMode);
  const isBarometerAvailable = usePressureStore(state => state.isBarometerAvailable);
  const readingsCount = usePressureStore(state => state.readingsCount);
  const { batteryUsedPercent } = useBatteryImpact();

  const batteryDisplay = batteryUsedPercent > 0
    ? `${batteryUsedPercent.toFixed(1)}%`
    : 'Measuring…';
  const batteryColor = batteryUsedPercent > 3
    ? colors.orange
    : batteryUsedPercent > 0
      ? colors.success
      : colors.textMuted;

  const sensorStatus = isBarometerAvailable ? '● Active' : '○ Receiver Mode';
  const sensorColor = isBarometerAvailable ? colors.success : colors.yellow;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Settings</Text>

        {/* Monitoring Section */}
        <Text style={styles.sectionTitle}>SENSOR CONTROL</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.label}>Background Monitoring</Text>
              <Text style={styles.description}>
                Continuously collects barometric pressure data even when the app is closed. This is the core feature that powers the BaroNet weather network.
              </Text>
            </View>
            <Switch
              value={monitoring}
              onValueChange={setMonitoring}
              trackColor={{ false: '#334155', true: 'rgba(16,185,129,0.4)' }}
              thumbColor={monitoring ? colors.success : '#64748B'}
            />
          </View>

          <View style={styles.separator} />

          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.label}>BaroNet Lite Mode</Text>
              <Text style={styles.description}>
                Receiver mode: collects no data, only receives emergency alerts. Ideal for phones without a barometer sensor or when you want to minimize battery usage.
              </Text>
              {liteMode && (
                <View style={styles.activeTag}>
                  <Text style={styles.activeTagText}>⚡ Battery saver active</Text>
                </View>
              )}
            </View>
            <Switch
              value={liteMode}
              onValueChange={setLiteMode}
              trackColor={{ false: '#334155', true: 'rgba(245,158,11,0.4)' }}
              thumbColor={liteMode ? colors.yellow : '#64748B'}
            />
          </View>
        </View>

        {/* Battery Impact Section */}
        <Text style={styles.sectionTitle}>BATTERY IMPACT</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Est. Daily Impact</Text>
            <Text style={[styles.infoValue, { color: batteryColor }]}>
              {batteryDisplay}
            </Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Readings Collected</Text>
            <Text style={styles.infoValue}>{readingsCount}</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Target</Text>
            <Text style={[styles.infoValue, { color: colors.success }]}>{'< 3% daily'}</Text>
          </View>
        </View>

        {/* About Section */}
        <Text style={styles.sectionTitle}>ABOUT</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>App Version</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Sensor Status</Text>
            <Text style={[styles.infoValue, { color: sensorColor }]}>{sensorStatus}</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Network</Text>
            <Text style={styles.infoValue}>BaroNet v1</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>BaroNet — Hyperlocal Weather Intelligence</Text>
          <Text style={styles.footerSubtext}>Built with ❤️ for community safety</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, marginBottom: 24 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  rowText: {
    flex: 1,
    marginRight: 12,
  },
  label: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  description: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  activeTag: {
    backgroundColor: 'rgba(245,158,11,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  activeTagText: {
    color: colors.yellow,
    fontSize: 11,
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    color: colors.textMuted,
    fontSize: 14,
  },
  infoValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  footerSubtext: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 4,
    opacity: 0.7,
  },
});
