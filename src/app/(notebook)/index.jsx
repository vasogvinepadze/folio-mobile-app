import { useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../../auth/session';
import { BookMark, Brand, Button, Loading, Notice, formatDate, usePageGutters } from '../../components/ui';
import { colors, radius, serif, space, styles } from '../../components/theme';
import { useProfile } from '../../hooks/use-profile';
import { useNotebook } from '../../hooks/use-notebook';
import { errorText } from '../../lib/auth';
import { supabase } from '../../lib/supabase';

export default function Dashboard() {
  const router = useRouter();
  const paddingHorizontal = usePageGutters();
  const { fontScale } = useWindowDimensions();
  const { session } = useSession();
  const notebook = useNotebook(session?.user.id);
  const profile = useProfile(session?.user.id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function signOut() {
    setBusy(true);
    setError('');
    try {
      const result = await supabase.auth.signOut({ scope: 'local' });
      if (result.error) throw result.error;
    } catch (cause) {
      setError(errorText(cause, 'Could not sign out. Try again.'));
    } finally { setBusy(false); }
  }

  return <SafeAreaView style={styles.page}>
    <FlatList data={notebook.notes} keyExtractor={item => item.id}
      contentContainerStyle={[styles.content, local.list, { paddingHorizontal }]}
      contentInsetAdjustmentBehavior="never"
      refreshing={notebook.phase === 'refreshing'}
      onRefresh={notebook.refresh}
      ListHeaderComponent={<View style={local.header}>
        <View style={styles.row}>
          <Brand />
          <View style={styles.row}>
            <Button tone="link" onPress={() => router.push('/profile')}>Profile</Button>
            <Button onPress={signOut} busy={busy} tone="link">Sign out</Button>
          </View>
        </View>
        <Notice>{error}</Notice>
        <View style={local.cover}>
          <View pointerEvents="none" style={local.spine} />
          <View pointerEvents="none" style={local.ribbon} />
          <Text accessibilityRole="header" style={[styles.heading, local.coverTitle]}>My notebook</Text>
          <Text style={[styles.meta, local.coverEmail]} selectable>{profile.name ?? session?.user.email}</Text>
          <View style={local.newNote}>
            <Button tone="accent" onPress={() => router.push('/notes/new')}>New note</Button>
          </View>
        </View>
        {Boolean(profile.error) && <View style={local.feedback}>
          <Notice>{profile.error}</Notice><Button tone="secondary" onPress={profile.retry}>Retry profile</Button>
        </View>}
        <Text accessibilityRole="header" style={styles.subheading}>Recent notes</Text>
        {Boolean(notebook.error) && <View style={local.feedback}>
          <Notice>{notebook.error}</Notice>
          <Button tone="secondary" onPress={notebook.retry} disabled={notebook.phase !== 'ready'}>Refresh notebook</Button>
        </View>}
      </View>}
      renderItem={({ item }) => <Pressable accessibilityRole="button"
        accessibilityLabel={item.title + ', updated ' + formatDate(item.updated_at)}
        accessibilityHint="Opens the saved note"
        onPress={() => router.push({ pathname: '/notes/[id]', params: { id: item.id } })}
        style={({ pressed }) => [local.note, pressed && local.notePressed]}>
        <View style={local.noteText}>
          <Text numberOfLines={fontScale > 1.3 ? undefined : 2} style={local.noteTitle}>{item.title}</Text>
          <Text style={styles.meta}>Updated {formatDate(item.updated_at)}</Text>
        </View>
        <View accessible={false} style={local.chevron} />
      </Pressable>}
      ListEmptyComponent={notebook.phase === 'loading' ? <Loading label="Loading notes…" />
        : !notebook.error && <View style={[styles.sheet, local.empty]}>
          <BookMark /><Text accessibilityRole="header" style={styles.subheading}>Your notebook is empty</Text>
          <Text style={styles.copy}>Tap New note to write your first entry.</Text>
        </View>}
      ListFooterComponent={notebook.hasMore && <Button tone="secondary" onPress={notebook.more}
        busy={notebook.phase === 'more'} disabled={notebook.phase !== 'ready'}>
        {notebook.phase === 'more' ? 'Loading more notes…' : 'Load more notes'}
      </Button>}
    />
  </SafeAreaView>;
}

const local = StyleSheet.create({
  list: { gap: space.sm },
  header: { gap: space.lg, paddingBottom: space.sm },
  cover: { paddingVertical: space.xxl, paddingLeft: 36, paddingRight: space.xl, backgroundColor: colors.green,
    borderRadius: radius.sheet, overflow: 'hidden', gap: space.sm },
  coverTitle: { color: colors.white, paddingRight: space.lg },
  coverEmail: { color: colors.paleInk },
  spine: { position: 'absolute', left: 10, top: 0, bottom: 0, width: 4,
    borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#648578' },
  ribbon: { position: 'absolute', right: space.xl, top: 0, height: 22, width: 14,
    backgroundColor: colors.gold, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  newNote: { alignSelf: 'flex-start', maxWidth: '100%', marginTop: space.sm },
  note: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 78,
    paddingVertical: space.lg, paddingHorizontal: space.lg, borderWidth: 1, borderRadius: radius.control,
    backgroundColor: colors.white, borderColor: colors.border },
  notePressed: { backgroundColor: colors.tint, borderColor: colors.green },
  noteText: { flex: 1, gap: space.xs },
  noteTitle: { color: colors.ink, fontFamily: serif, fontSize: 22, lineHeight: 28 },
  chevron: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2,
    borderColor: colors.green, transform: [{ rotate: '45deg' }] },
  feedback: { gap: space.sm },
  empty: { paddingVertical: space.xl, alignItems: 'flex-start', gap: space.md },
});
