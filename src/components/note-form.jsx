import { useEffect, useRef, useState } from 'react';
import { Alert, View, useWindowDimensions } from 'react-native';
import { usePreventRemove } from 'expo-router';
import { useSession } from '../auth/session';
import { errorText } from '../lib/auth';
import { serif, styles } from './theme';
import { Button, Field, Notice } from './ui';
import { NoteFormLayout } from './note-form-layout';

export function NoteForm({ note, onSave, onSaved, onCancel }) {
  const { session } = useSession();
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const saving = useRef(false);
  const bodyInput = useRef(null);
  const { height } = useWindowDimensions();
  const mounted = useRef(false);
  const dirty = title !== (note?.title ?? '') || body !== (note?.body ?? '');

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function confirmDiscard(leave) {
    if (saving.current) return;
    if (!dirty) return leave();
    Alert.alert('Discard changes?', 'Your note has unsaved changes.', [
      { text: 'Keep writing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => {
        if (!mounted.current) return;
        setLeaving(true);
        leave();
      } },
    ]);
  }

  const disablePrevention = usePreventRemove(Boolean(session && !leaving && (dirty || busy)),
    ({ repeat }) => confirmDiscard(repeat));

  async function save() {
    if (saving.current || !session) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const saved = await onSave(title, body);
      if (!mounted.current) return;
      setLeaving(true);
      disablePrevention();
      onSaved(saved);
    } catch (cause) {
      if (mounted.current) setError(errorText(cause, 'Could not save this note. Try again.'));
    } finally {
      saving.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  const actions = <>
    <Button busy={busy} disabled={Boolean(note) && !dirty} onPress={save}>
      {busy ? 'Saving…' : note ? 'Save changes' : 'Save note'}
    </Button>
    {onCancel && <Button tone="link" disabled={busy} onPress={() => confirmDiscard(onCancel)}>Cancel</Button>}
  </>;

  return <NoteFormLayout actions={actions}>{(fieldHeight = height) => <>
    <View style={styles.sheet}>
      <Field label="Title" placeholder="Name your note" value={title} onChangeText={setTitle} editable={!busy}
        style={{ fontFamily: serif, fontSize: 23 }} returnKeyType="next" submitBehavior="submit"
        onSubmitEditing={() => bodyInput.current?.focus()} />
      <Field label="Body (optional)" inputRef={bodyInput} multiline textAlignVertical="top" placeholder="Write here…"
        style={{ minHeight: Math.min(fieldHeight, 300, Math.max(140, height * 0.28)),
          maxHeight: Math.min(fieldHeight, Math.max(220, height * 0.55)), fontSize: 18, lineHeight: 27 }}
        scrollEnabled value={body} onChangeText={setBody} editable={!busy} />
    </View>
    <Notice>{error}</Notice>
  </>}</NoteFormLayout>;
}
