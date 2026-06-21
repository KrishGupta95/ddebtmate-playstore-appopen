import 'react-native-url-polyfill/auto';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';

const env = typeof process !== 'undefined' && process.env ? process.env : {};

const supabaseUrl =
  env.EXPO_PUBLIC_SUPABASE_URL || 'https://ebudaojmyizgfhukhzho.supabase.co';

const supabaseKey =
  env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_-cIBKJ_jPwQxyuoYmXgUiw_wGvJNkVc';

const secureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

const SECURE_STORE_CHUNK_SIZE = 1500;

async function getStoredChunkCount(key) {
  const chunkCount = await SecureStore.getItemAsync(`${key}.chunks`);
  const parsed = Number(chunkCount);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
}

async function removeChunkedItem(key) {
  const chunkCount = await getStoredChunkCount(key);
  const removals = [SecureStore.deleteItemAsync(key), SecureStore.deleteItemAsync(`${key}.chunks`)];

  for (let i = 0; i < chunkCount; i += 1) {
    removals.push(SecureStore.deleteItemAsync(`${key}.${i}`));
  }

  await Promise.all(removals);
}

const secureAuthStorage = {
  getItem: async (key) => {
    const chunkCount = await getStoredChunkCount(key);
    if (!chunkCount) return SecureStore.getItemAsync(key);

    const chunks = await Promise.all(
      Array.from({ length: chunkCount }, (_, index) => SecureStore.getItemAsync(`${key}.${index}`))
    );

    return chunks.every((chunk) => typeof chunk === 'string') ? chunks.join('') : null;
  },
  setItem: async (key, value) => {
    await removeChunkedItem(key);

    if (value.length <= SECURE_STORE_CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value, secureStoreOptions);
      return;
    }

    const chunks = value.match(new RegExp(`.{1,${SECURE_STORE_CHUNK_SIZE}}`, 'g')) || [];
    await Promise.all(
      chunks.map((chunk, index) => SecureStore.setItemAsync(`${key}.${index}`, chunk, secureStoreOptions))
    );
    await SecureStore.setItemAsync(`${key}.chunks`, String(chunks.length), secureStoreOptions);
  },
  removeItem: removeChunkedItem,
};

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: secureAuthStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});
