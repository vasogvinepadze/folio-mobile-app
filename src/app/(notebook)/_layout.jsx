import { Stack } from 'expo-router';
import { useSession } from '../../auth/session';
import { colors } from '../../components/ui';

export const unstable_settings = { initialRouteName: 'index' };

export default function NotebookLayout() {
  const { session } = useSession();
  return <Stack key={session?.user.id} screenOptions={{ headerTintColor: colors.green,
    headerShadowVisible: false, headerStyle: { backgroundColor: colors.paper },
    contentStyle: { backgroundColor: colors.paper }, headerBackButtonDisplayMode: 'minimal' }}>
    <Stack.Screen name="index" options={{ headerShown: false }} />
    <Stack.Screen name="profile" options={{ title: 'Profile' }} />
    <Stack.Screen name="notes/new" options={{ title: 'New note' }} />
    <Stack.Screen name="notes/[id]" options={{ title: 'Saved note' }} />
  </Stack>;
}
