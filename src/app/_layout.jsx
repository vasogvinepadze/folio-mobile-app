import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';
import { SessionProvider, useSession } from '../auth/session';
import { supabase } from '../lib/supabase';
import { Button, Loading, Notice, Page, colors, styles } from '../components/ui';

function Routes() {
  const { session, loading, error, retry } = useSession();
  if (!supabase) return <Page top><Text style={styles.heading}>Connect your notebook</Text>
    <Text style={styles.copy}>Set the Supabase project URL and publishable key in the project’s .env file, then restart Expo.</Text></Page>;
  if (loading) return <Page top><Loading label="Opening your notebook…" /></Page>;
  if (error) return <Page top><Notice>{error}</Notice><Button onPress={retry}>Try again</Button></Page>;
  return <Stack screenOptions={{ headerStyle: { backgroundColor: colors.paper }, headerTintColor: colors.ink,
    headerShadowVisible: false, contentStyle: { backgroundColor: colors.paper } }}>
    <Stack.Protected guard={Boolean(session)}>
      <Stack.Screen name="(notebook)" options={{ headerShown: false }} />
    </Stack.Protected>
    <Stack.Protected guard={!session}>
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
    </Stack.Protected>
    <Stack.Screen name="auth/confirm" options={{ title: 'Confirm email' }} />
  </Stack>;
}

export default function Layout() {
  return <SessionProvider><StatusBar style="dark" /><Routes /></SessionProvider>;
}
