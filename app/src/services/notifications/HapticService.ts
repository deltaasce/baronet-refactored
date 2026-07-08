import { NativeModules, Platform } from 'react-native';
const { HapticModule } = NativeModules;

export const HapticService = {
  pressurePulse: async () => {
    if (Platform.OS === 'android' && HapticModule) {
      HapticModule.pressurePulse();
    }
  },
  warningBuzz: async () => {
    if (Platform.OS === 'android' && HapticModule) {
      HapticModule.warningBuzz();
    }
  }
};
