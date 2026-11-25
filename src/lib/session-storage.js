import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';

const keyName = 'folio.session.encryption-key.v1';
let pendingKey;

async function loadKey() {
  const saved = await SecureStore.getItemAsync(keyName);
  if (saved) return AESEncryptionKey.import(saved, 'hex');
  const key = await AESEncryptionKey.generate();
  await SecureStore.setItemAsync(keyName, await key.encoded('hex'), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return key;
}

function encryptionKey() {
  pendingKey ??= loadKey().finally(() => { pendingKey = undefined; });
  return pendingKey;
}

// Only the short encryption key enters Keychain/Keystore. Session sizes vary.
export const sessionStorage = {
  async getItem(name) {
    const saved = await AsyncStorage.getItem(name);
    if (!saved) return null;
    const keyHex = await SecureStore.getItemAsync(keyName);
    if (!keyHex) return null;
    const key = await AESEncryptionKey.import(keyHex, 'hex');
    const bytes = await aesDecryptAsync(AESSealedData.fromCombined(saved), key);
    return new TextDecoder().decode(bytes);
  },
  async setItem(name, value) {
    const sealed = await aesEncryptAsync(new TextEncoder().encode(value), await encryptionKey());
    await AsyncStorage.setItem(name, await sealed.combined('base64'));
  },
  removeItem: (name) => AsyncStorage.removeItem(name),
};
