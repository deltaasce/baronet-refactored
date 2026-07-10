import * as Location from 'expo-location';
import { Platform, Alert, Linking } from 'react-native';
import messaging from '@react-native-firebase/messaging';

export const requestAppPermissions = async () => {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') {
    Alert.alert('Permission Required', 'Location access is needed for hyperlocal weather alerts.');
    return false;
  }
  const bg = await Location.requestBackgroundPermissionsAsync();
  if (bg.status !== 'granted') {
    Alert.alert('Background Location', 'Enable background location for continuous monitoring.');
  }
  const notif = await messaging().requestPermission();
  if (notif === messaging.AuthorizationStatus.DENIED) {
    console.log('Notification permission denied');
  }
  return true;
};
