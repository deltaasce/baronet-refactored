import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import * as Location from 'expo-location';
import messaging from '@react-native-firebase/messaging';
import { Barometer } from 'expo-sensors';
import { useUserStore } from '../store/useUserStore';
import { colors } from '../theme/colors';

const { width } = Dimensions.get('window');

const IntroSwiper = ({ onNext }: { onNext: () => void }) => {
  return (
    <View style={styles.centerContent}>
      <Text style={styles.title}>Welcome to BaroNet</Text>
      <Text style={styles.subtitle}>Your phone can detect storms and protect your community.</Text>
      <TouchableOpacity style={styles.button} onPress={onNext}>
        <Text style={styles.buttonText}>Get Started</Text>
      </TouchableOpacity>
    </View>
  );
};

const PermissionPrompt = ({ onRequest }: { onRequest: () => void }) => {
  return (
    <View style={styles.centerContent}>
      <Text style={styles.title}>Permissions</Text>
      <Text style={styles.subtitle}>We need location and notifications to alert you of incoming storms.</Text>
      <TouchableOpacity style={styles.button} onPress={onRequest}>
        <Text style={styles.buttonText}>Grant Permissions</Text>
      </TouchableOpacity>
    </View>
  );
};

const HardwareCheck = ({ onContinue }: { onContinue: () => void }) => {
  return (
    <View style={styles.centerContent}>
      <Text style={styles.title}>Checking Hardware</Text>
      <Text style={styles.subtitle}>We are checking if your phone has a barometer...</Text>
      <TouchableOpacity style={styles.button} onPress={onContinue}>
        <Text style={styles.buttonText}>Continue</Text>
      </TouchableOpacity>
    </View>
  );
};

export const OnboardingScreen = ({ navigation }: any) => {
  const [step, setStep] = useState(0);
  const setUserMode = useUserStore((state: any) => state.setMode);

  const requestPermissions = async () => {
    try {
      await Location.requestForegroundPermissionsAsync();
      await Location.requestBackgroundPermissionsAsync();
      await messaging().requestPermission();
    } catch (error) {
      console.log("Permission error", error);
    }
    setStep(2);
  };

  const checkHardware = async () => {
    const hasBarometer = await Barometer.isAvailableAsync();
    if (hasBarometer) {
      setUserMode('CONTRIBUTOR');
    } else {
      setUserMode('RECEIVER');
    }
    navigation.replace('MainTabs');
  };

  return (
    <View style={styles.container}>
      {step === 0 && <IntroSwiper onNext={() => setStep(1)} />}
      {step === 1 && <PermissionPrompt onRequest={requestPermissions} />}
      {step === 2 && <HardwareCheck onContinue={checkHardware} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: colors.background 
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  button: {
    backgroundColor: colors.accent,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  }
});
