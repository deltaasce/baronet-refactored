import remoteConfig from '@react-native-firebase/remote-config';
import { DEFAULT_THRESHOLDS } from '../../utils/constants';

export class RemoteConfigService {
  static async initialize() {
    await remoteConfig().setConfigSettings({
      minimumFetchIntervalMillis: 3600000, // 1 hour for beta
    });
    await remoteConfig().setDefaults(DEFAULT_THRESHOLDS);
    await remoteConfig().fetchAndActivate();
  }

  static getThresholds() {
    return {
      notable: remoteConfig().getValue('threshold_notable').asNumber(),
      severe: remoteConfig().getValue('threshold_severe').asNumber(),
      extreme: remoteConfig().getValue('threshold_extreme').asNumber(),
    };
  }
}
