import { useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useSession } from '../../../auth/session';
import { Button, Loading, Notice, Page, formatDate, styles } from '../../../components/ui';
import { NoteForm } from '../../../components/note-form';
import { errorText } from '../../../lib/auth';
import { deleteNote, readNote, updateNote } from '../../../lib/notes';
import { supabase } from '../../../lib/supabase';

export default function SavedNote() {
  const { id } = useLocalSearchParams();
  const { session } = useSession();
  // Remount the reader when switching notes, before displaying any prior content.
  return session && <Reader key={session.user.id + '/' + id} id={id} owner={session.user.id} />;
}

function Reader({ owner, id }) {
  const [note, setNote] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    readNote(supabase, owner, id).then(value => {
      if (active) setNote(value);
    }).catch(cause => {
      if (active) setError(errorText(cause, 'Could not open this note.'));
    });
    return () => { active = false; };
  }, [owner, id, attempt]);

  function retry() {
    setError('');
    setAttempt(n => n + 1);
  }

  if (error) return <Page><Notice>{error}</Notice><Button onPress={retry}>Try again</Button></Page>;
  if (!note) return <Page><Loading label="Opening note…" /></Page>;
  return <NoteDetail note={note} owner={owner} onUpdated={setNote} />;
}

function NoteDetail({ note, owner, onUpdated }) {
  const router = useRouter();
  const { session } = useSession();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const mounted = useRef(false);
  const allowRemoval = usePreventRemove(Boolean(session && deleting));

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function remove() {
    if (pending.current || !mounted.current) return;
    pending.current = true;
    setDeleting(true);
    setError('');
    try {
      await deleteNote(supabase, owner, note);
      if (mounted.current) {
        setDeleting(false);
        allowRemoval();
        router.dismissTo('/');
      }
    } catch (cause) {
      if (mounted.current) setError(errorText(cause, 'Could not delete this note. Try again.'));
    } finally {
      pending.current = false;
      if (mounted.current) setDeleting(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Delete note?', '“' + note.title + '” will be permanently deleted.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: remove },
    ], { cancelable: true });
  }

  if (editing) return <>
    <Stack.Screen options={{ title: 'Edit note' }} />
    <NoteForm note={note}
      onSave={(title, body) => updateNote(supabase, owner, note, title, body)}
      onSaved={saved => { onUpdated(saved); setEditing(false); }}
      onCancel={() => setEditing(false)}
    />
  </>;
  return <Page>
    <Stack.Screen options={{ title: 'Saved note' }} />
    <View style={styles.row}>
      <Text style={styles.meta}>Updated {formatDate(note.updated_at)}</Text>
      <Button tone="secondary" disabled={deleting} onPress={() => { setError(''); setEditing(true); }}>Edit note</Button>
    </View>
    <View style={styles.sheet}>
      <Text accessibilityRole="header" selectable style={styles.heading}>{note.title}</Text>
      {Boolean(note.body) && <>
        <View style={styles.rule} />
        <Text selectable style={styles.reading}>{note.body}</Text>
      </>}
    </View>
    <Notice>{error}</Notice>
    <Button tone="danger" busy={deleting} onPress={confirmDelete}>{deleting ? 'Deleting…' : 'Delete note'}</Button>
  </Page>;
}
