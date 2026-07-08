import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StormMap } from '../components/map/StormMap';
import { colors } from '../theme/colors';

export default function MapScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Neighborhood Storm Map</Text>
      </View>
      <StormMap />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 16, backgroundColor: colors.surface },
  title: { fontSize: 18, fontWeight: 'bold', color: colors.text }
});
