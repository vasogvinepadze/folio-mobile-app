import { useCallback, useReducer, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { listNotes } from '../lib/notes';
import { initialNotebook, notebookReducer } from '../lib/notebook-state';
import { supabase } from '../lib/supabase';
import { errorText } from '../lib/auth';

export function useNotebook(owner) {
  const [state, dispatch] = useReducer(notebookReducer, initialNotebook);
  const current = useRef(0);
  const pending = useRef(false);

  const fetchPage = useCallback(async (type, after = null) => {
    if (!owner || (type === 'more' && (!after || pending.current))) return;
    const token = ++current.current;
    pending.current = true;
    dispatch({ type });
    try {
      const page = await listNotes(supabase, owner, after);
      if (token === current.current) dispatch({ type: 'received', page });
    } catch (cause) {
      if (token === current.current) {
        dispatch({ type: 'failed', error: errorText(cause, 'Could not load your notes.') });
      }
    } finally {
      if (token === current.current) pending.current = false;
    }
  }, [owner]);

  useFocusEffect(useCallback(() => {
    void fetchPage('reload');
    return () => {
      current.current++;
      if (pending.current) {
        pending.current = false;
        dispatch({ type: 'cancelled' });
      }
    };
  }, [fetchPage]));

  return {
    ...state,
    notes: state.notes ?? [],
    refresh: () => fetchPage('pull'),
    retry: () => fetchPage('reload'),
    more: () => fetchPage('more', state.notes?.at(-1)),
  };
}
