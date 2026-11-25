import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Brand, Button, Field, Notice, Page, styles } from '../components/ui';
import { errorText, submitCredentials } from '../lib/auth';
import { supabase } from '../lib/supabase';

export default function SignIn() {
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const passwordInput = useRef(null);
  async function submit() {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const result = await submitCredentials(supabase.auth, email, password, registering);
      if (result === 'confirm') {
        setNotice('Check your email for the confirmation link. Open it on this device, then return to your notebook.');
        setRegistering(false);
        setPassword('');
      }
    } catch (cause) {
      setError(errorText(cause, 'Could not access your account.'));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  function toggle() {
    setRegistering(!registering);
    setError('');
    setNotice('');
    setPassword('');
  }
  return <Page top narrow>
    <Brand />
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={styles.heading}>{registering ? 'Create your account' : 'Open your notebook'}</Text>
      <Text style={styles.copy}>{registering ? 'Save your notes to a private notebook.' : 'Sign in to read and write your notes.'}</Text>
    </View>
    <Notice info>{notice}</Notice>
    <View style={styles.sheet}>
      <Field label="Email address" keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
        autoComplete="email" value={email} onChangeText={setEmail} editable={!busy}
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordInput.current?.focus()} />
      <Field label="Password" inputRef={passwordInput} secureTextEntry autoCapitalize="none" autoCorrect={false}
        autoComplete={registering ? 'new-password' : 'current-password'} value={password} onChangeText={setPassword}
        placeholder={registering ? 'At least 8 characters' : undefined} editable={!busy}
        returnKeyType="go" onSubmitEditing={submit} />
      <Notice>{error}</Notice>
      <Button onPress={submit} busy={busy}>{registering ? 'Create account' : 'Sign in'}</Button>
    </View>
    <Button onPress={toggle} disabled={busy} tone="link">{registering ? 'Already registered? Sign in' : 'Create an account'}</Button>
  </Page>;
}
