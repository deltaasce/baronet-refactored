import * as SecureStore from 'expo-secure-store';
import { v4 as uuidv4 } from 'uuid';

const DEVICE_ID_KEY = 'baronet_anon_device_id';
const ID_EXPIRY_KEY = 'baronet_anon_device_id_expiry';

export class DataAnonymizer {
  static async getAnonDeviceId(): Promise<string> {
    const expiry = await SecureStore.getItemAsync(ID_EXPIRY_KEY);
    const now = Date.now();

    if (!expiry || now > parseInt(expiry, 10)) {
      const newId = uuidv4();
      const newExpiry = now + 24 * 60 * 60 * 1000; // 24 hours
      await SecureStore.setItemAsync(DEVICE_ID_KEY, newId);
      await SecureStore.setItemAsync(ID_EXPIRY_KEY, newExpiry.toString());
      return newId;
    }
    return (await SecureStore.getItemAsync(DEVICE_ID_KEY)) as string;
  }
}
