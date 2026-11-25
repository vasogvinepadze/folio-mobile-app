import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { usePreventRemove } from 'expo-router';
import { useSession } from '../../auth/session';
import { Button, Field, Loading, Notice, Page } from '../../components/ui';
import { space, styles } from '../../components/theme';
import { useProfile } from '../../hooks/use-profile';
import { errorText } from '../../lib/auth';
import { ProfileConflict, saveProfile } from '../../lib/profiles';
import { supabase } from '../../lib/supabase';

export default function Profile() {
  const { session } = useSession();
  const profile = useProfile(session?.user.id);
  if (!session) return null;
  return <Page narrow>
    <View style={styles.sheet}>
      <View style={{ gap: space.xs }}>
        <Text style={styles.label}>Email address</Text>
        <Text selectable style={styles.copy}>{session.user.email}</Text>
      </View>
      <View style={styles.rule} />
      {profile.loading ? <Loading label="Loading profile…" /> : profile.error ? <>
        <Notice>{profile.error}</Notice>
        <Button tone="secondary" onPress={profile.retry}>Retry</Button>
      </> : <DisplayNameForm key={session.user.id} userId={session.user.id} initialName={profile.name} />}
    </View>
  </Page>;
}

function DisplayNameForm({ userId, initialName }) {
  const [saved, setSaved] = useState(initialName);
  const [draft, setDraft] = useState(initialName ?? '');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const { session } = useSession();
  usePreventRemove(Boolean(session && busy));

  function edit(value) {
    setDraft(value);
    setSuccess('');
    setError('');
  }

  async function save() {
    if (pending.current || !session || draft === (saved ?? '')) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const name = await saveProfile(supabase, userId, saved, draft);
      setSaved(name);
      setDraft(name);
      setSuccess('Display name saved.');
    } catch (cause) {
      if (cause instanceof ProfileConflict) {
        setSaved(cause.savedName);
        setError(cause.savedName === null
          ? 'Your saved profile is missing. Save again to create it with this name.'
          : 'Your saved name is now “' + cause.savedName + '”. Save again to replace it with your draft.');
      } else {
        setError(errorText(cause, 'Could not save your display name. Try again.'));
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <>
    <Field label="Display name" placeholder="Your name" autoCapitalize="words" autoCorrect={false}
      value={draft} editable={!busy} onChangeText={edit} returnKeyType="done" onSubmitEditing={save} />
    <Text style={styles.meta}>Shown on your notebook. Use 1–80 characters.</Text>
    <Notice>{error}</Notice>
    <Notice info>{success}</Notice>
    <Button onPress={save} busy={busy} disabled={draft === (saved ?? '')}>{busy ? 'Saving…' : 'Save changes'}</Button>
  </>;
}
