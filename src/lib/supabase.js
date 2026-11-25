import 'react-native-url-polyfill/auto';
import { createClient, processLock } from '@supabase/supabase-js';
import { readConfig } from './config';
import { sessionStorage } from './session-storage';

const config = readConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const supabase = config && createClient(config.url, config.key, {
  auth: {
    storage: sessionStorage, lock: processLock, persistSession: true,
    detectSessionInUrl: false, autoRefreshToken: true, flowType: 'pkce',
  },
});
