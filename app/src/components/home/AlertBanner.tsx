import React, { useEffect, useRef } from 'react';
import { Animated, Text, TouchableOpacity, StyleSheet, View } from 'react-native';
import { useAlertStore } from '../../store/useAlertStore';
import { colors } from '../../theme/colors';

/**
 * AlertBanner — slides in from top when there is an active alert.
 * Uses a native emoji (⚠️) instead of lucide-react-native's AlertTriangle icon,
 * which may not render correctly in bare React Native.
 */
export const AlertBanner = ({ navigation }: any) => {
  const activeAlerts = useAlertStore((state: any) => state.activeAlerts);
  const activeAlert = activeAlerts && activeAlerts.length > 0 ? activeAlerts[activeAlerts.length - 1] : null;
  const translateY = useRef(new Animated.Value(-150)).current;

  useEffect(() => {
    if (activeAlert) {
      Animated.spring(translateY, { 
        toValue: 0, 
        useNativeDriver: true,
        friction: 8,
        tension: 40
      }).start();
    } else {
      Animated.timing(translateY, { 
        toValue: -150, 
        duration: 300,
        useNativeDriver: true 
      }).start();
    }
  }, [activeAlert]);

  if (!activeAlert) return null;

  let bgColor = colors.yellow;
  if (activeAlert.tier === 'RED') bgColor = colors.red;
  else if (activeAlert.tier === 'ORANGE') bgColor = colors.orange;

  return (
    <Animated.View style={[styles.bannerContainer, { transform: [{ translateY }] }]}>
      <TouchableOpacity 
        style={[styles.banner, { backgroundColor: bgColor }]}
        activeOpacity={0.8}
        onPress={() => navigation?.navigate?.('AlertDetail', { alertId: activeAlert.alertId })}
      >
        <Text style={styles.icon}>⚠️</Text>
        <View style={styles.textContainer}>
          <Text style={styles.title}>
            {activeAlert.tier} ALERT
          </Text>
          <Text style={styles.message}>
            {activeAlert.message || 'Severe pressure drop detected in your area. Tap for details.'}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bannerContainer: { 
    position: 'absolute', 
    top: 50, // Account for safe area
    left: 16, 
    right: 16, 
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
  },
  icon: {
    fontSize: 24,
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: { 
    color: '#FFFFFF', 
    fontWeight: 'bold', 
    fontSize: 16,
    marginBottom: 4,
  },
  message: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
  }
});
