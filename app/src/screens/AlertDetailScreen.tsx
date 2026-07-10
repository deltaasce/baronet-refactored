import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useAlertStore } from '../store/useAlertStore';
import { AlertPayload } from '../types/alert';
import Share from 'react-native-share';
import firestore from '@react-native-firebase/firestore';

// TODO: Replace with real map components from components/map/
const StormMap = ({ h3Indices }: { h3Indices: string[] }) => (
  <View style={styles.mapMock}>
    <Text style={styles.mapText}>StormMap: Centered on {h3Indices[0] || 'Unknown'}</Text>
  </View>
);

const HexGridOverlay = ({ hexes, color }: { hexes: string[], color: string }) => (
  <View style={styles.hexOverlay}>
    <Text style={{color}}>HexGridOverlay: {hexes.length} hexes</Text>
  </View>
);

export const AlertDetailScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const alertId = route.params?.alertId;
  const [alert, setAlert] = useState<AlertPayload | null>(null);

  const activeAlerts = useAlertStore((state) => state.activeAlerts);

  useEffect(() => {
    const foundAlert = activeAlerts.find(a => a.alertId === alertId);
    if (foundAlert) {
      setAlert(foundAlert);
    } else {
      console.log(`Alert ${alertId} not in store. Fetching from Firestore.`);
      firestore().collection('alerts').doc(alertId).get().then(doc => {
        if (doc.exists) {
          const data = doc.data();
          setAlert({
            alertId: doc.id,
            tier: data?.tier || 'YELLOW',
            h3Indices: data?.h3Indices ? (typeof data.h3Indices === 'string' ? JSON.parse(data.h3Indices) : data.h3Indices) : [],
            delta: data?.delta,
            score: data?.score || 0,
            message: data?.message || 'No details available'
          });
        }
      }).catch(err => console.error("Error fetching alert:", err));
    }
  }, [alertId, activeAlerts]);

  if (!alert) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading Alert Details...</Text>
      </View>
    );
  }

  const tierColors = {
    YELLOW: '#EAB308',
    ORANGE: '#F97316',
    RED: '#EF4444'
  };

  const tierColor = tierColors[alert.tier];

  const handleShare = async () => {
    const url = `baronet://alert/${alert.alertId}`;
    try {
      await Share.open({
        title: 'Share BaroNet Alert',
        message: `⚠️ BaroNet Alert: ${alert.message}\nCheck it out here: ${url}`,
        url: url,
      });
    } catch (error: any) {
      console.log('Share dismissed or failed:', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.headerBanner, { backgroundColor: tierColor }]}>
        <Text style={styles.headerTitle}>Alert: {alert.tier}</Text>
        <Text style={styles.headerSubtitle}>ID: {alert.alertId}</Text>
      </View>

      <View style={styles.mapContainer}>
        <StormMap h3Indices={alert.h3Indices} />
        <HexGridOverlay hexes={alert.h3Indices} color={tierColor} />
      </View>

      <View style={styles.contextContainer}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Flood Risk</Text>
          <Text style={styles.cardText}>Score: {alert.score}</Text>
          {alert.delta !== undefined && (
            <Text style={styles.cardText}>Pressure Delta: {alert.delta} hPa</Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Weather Context</Text>
          <Text style={styles.cardText}>{alert.message}</Text>
        </View>
      </View>

      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
          <Text style={styles.shareButtonText}>Share Alert</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  loadingText: {
    color: '#F8FAFC',
    textAlign: 'center',
    marginTop: 50,
  },
  headerBanner: {
    padding: 16,
    paddingTop: 48, // approximate safe area
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  mapContainer: {
    height: 250,
    position: 'relative',
    backgroundColor: '#1E293B',
  },
  mapMock: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapText: {
    color: '#94A3B8',
  },
  hexOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    borderRadius: 8,
  },
  contextContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 8,
  },
  cardText: {
    fontSize: 14,
    color: '#CBD5E1',
    marginBottom: 4,
  },
  actionBar: {
    padding: 16,
    marginTop: 'auto',
  },
  shareButton: {
    backgroundColor: '#3B82F6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  shareButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
