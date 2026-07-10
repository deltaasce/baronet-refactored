import { NativeModules, Platform } from 'react-native';
const { BarometerModule } = NativeModules;

export const checkBarometerAvailability = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;
  if (!BarometerModule) {
    console.warn('BarometerModule not linked in native build');
    return false;
  }
  try {
    const available = await BarometerModule.isAvailable();
    return available === true;
  } catch (error) {
    console.warn('BarometerModule.isAvailable() threw:', error);
    return false;
  }
};
