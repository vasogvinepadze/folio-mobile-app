import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { errorText } from '../lib/auth';
import { readProfile } from '../lib/profiles';
import { supabase } from '../lib/supabase';

export function useProfile(userId) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useFocusEffect(useCallback(() => {
    if (!userId) return;
    let active = true;
    readProfile(supabase, userId).then(name => {
      if (active) setResult({ userId, attempt, name });
    }).catch(cause => {
      if (active) setResult({ userId, attempt, error: errorText(cause, 'Could not load your profile.') });
    });
    return () => { active = false; };
  }, [userId, attempt]));

  const current = result?.userId === userId && result?.attempt === attempt ? result : null;
  return { loading: !current, name: current?.name ?? null, error: current?.error ?? '',
    retry: () => setAttempt(value => value + 1) };
}
