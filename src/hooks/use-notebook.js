import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { listNotes } from '../lib/notes';
import { supabase } from '../lib/supabase';
import { errorText } from '../lib/auth';

export function useNotebook(owner) {
  const [notes, setNotes] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [phase, setPhase] = useState('loading');
  const [error, setError] = useState('');
  const current = useRef(0);
  const pending = useRef(false);

  const fetchPage = useCallback(async (after = null) => {
    if (!owner || (after && pending.current)) return;
    const token = ++current.current;
    pending.current = true;
    setPhase(after ? 'more' : 'loading');
    setError('');
    try {
      const result = await listNotes(supabase, owner, after);
      if (token !== current.current) return;
      setNotes(previous => after ? [...previous, ...result.notes] : result.notes);
      setHasMore(result.hasMore);
    } catch (cause) {
      if (token === current.current) setError(errorText(cause, 'Could not load your notes.'));
    } finally {
      if (token === current.current) {
        pending.current = false;
        setPhase('ready');
      }
    }
  }, [owner]);

  useFocusEffect(useCallback(() => {
    void fetchPage();
    return () => { current.current++; };
  }, [fetchPage]));

  return { notes, hasMore, phase, error, refresh: () => fetchPage(),
    more: () => fetchPage(notes[notes.length - 1]) };
}
