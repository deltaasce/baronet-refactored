import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import messaging from '@react-native-firebase/messaging';
import { NativeModules, Platform } from 'react-native';
import { useUserStore } from '../store/useUserStore';
import { colors } from '../theme/colors';

const { width } = Dimensions.get('window');

const IntroSwiper = ({ onNext }: { onNext: () => void }) => {
  return (
    <View style={styles.centerContent}>
      <Text style={styles.bigEmoji}>🌊</Text>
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
      <Text style={styles.bigEmoji}>🔐</Text>
      <Text style={styles.title}>Permissions</Text>
      <Text style={styles.subtitle}>We need location and notifications to alert you of incoming storms.</Text>
      <TouchableOpacity style={styles.button} onPress={onRequest}>
        <Text style={styles.buttonText}>Grant Permissions</Text>
      </TouchableOpacity>
    </View>
  );
};

const HardwareCheck = ({ onContinue, isChecking }: { onContinue: () => void; isChecking: boolean }) => {
  return (
    <View style={styles.centerContent}>
      <Text style={styles.bigEmoji}>📡</Text>
      <Text style={styles.title}>Checking Hardware</Text>
      <Text style={styles.subtitle}>We are checking if your phone has a barometer...</Text>
      {isChecking ? (
        <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 24 }} />
      ) : (
        <TouchableOpacity style={styles.button} onPress={onContinue}>
          <Text style={styles.buttonText}>Continue</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export const OnboardingScreen = ({ navigation, onComplete }: any) => {
  const [step, setStep] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const setMode = useUserStore((state) => state.setMode);
  const setOnboardingComplete = useUserStore((state) => state.setOnboardingComplete);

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
    setIsChecking(true);
    try {
      let hasBarometer = false;
      
      if (Platform.OS === 'android' && NativeModules.BarometerModule) {
        hasBarometer = await NativeModules.BarometerModule.isAvailable();
      }

      if (hasBarometer) {
        setMode('CONTRIBUTOR');
      } else {
        setMode('RECEIVER');
      }
      setOnboardingComplete(true);
      onComplete?.();
    } catch (error) {
      console.log("Hardware check error", error);
      setMode('RECEIVER');
      setOnboardingComplete(true);
      onComplete?.();
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <View style={styles.container}>
      {step === 0 && <IntroSwiper onNext={() => setStep(1)} />}
      {step === 1 && <PermissionPrompt onRequest={requestPermissions} />}
      {step === 2 && <HardwareCheck onContinue={checkHardware} isChecking={isChecking} />}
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
  bigEmoji: {
    fontSize: 64,
    marginBottom: 16,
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
