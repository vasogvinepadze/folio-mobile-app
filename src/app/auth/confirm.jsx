import { useEffect, useRef, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Loading, Notice, Page } from '../../components/ui';
import { useSession } from '../../auth/session';
import { supabase } from '../../lib/supabase';

export default function Confirm() {
  const { code } = useLocalSearchParams();
  const { session } = useSession();
  if (session) return <Redirect href="/" />;
  const confirmationCode = typeof code === 'string' ? code : '';
  return <ConfirmationLink key={confirmationCode} code={confirmationCode} />;
}

function ConfirmationLink({ code }) {
  const router = useRouter();
  const request = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!code) return;
    let active = true;
    request.current ??= supabase.auth.exchangeCodeForSession(code);
    request.current.then(({ error: issue }) => {
      if (active && issue) setError('This link could not open a session. Try signing in with your email and password.');
    }).catch(() => {
      if (active) setError('Could not finish confirmation. Check your connection and reopen the email link.');
    });
    return () => { active = false; };
  }, [code]);
  const message = code ? error : 'This confirmation link is incomplete or has expired.';
  return <Page>{message ? <><Notice>{message}</Notice><Button onPress={() => router.replace('/sign-in')}>Go to sign in</Button></>
    : <Loading label="Confirming your email…" />}</Page>;
}
