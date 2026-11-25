import { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { observeSession } from '../lib/observe-session';
import { supabase } from '../lib/supabase';

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }) {
  const [state, setState] = useState({ session: null, loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    const auth = supabase.auth;
    const unsubscribe = observeSession(auth, setState);
    const refresh = status => status === 'active' ? auth.startAutoRefresh() : auth.stopAutoRefresh();
    refresh(AppState.currentState);
    const listener = AppState.addEventListener('change', refresh);
    return () => {
      unsubscribe();
      listener.remove();
      auth.stopAutoRefresh();
    };
  }, [attempt]);

  function retry() {
    setState({ session: null, loading: true });
    setAttempt(value => value + 1);
  }
  return <SessionContext.Provider value={{ ...state, retry }}>{children}</SessionContext.Provider>;
}
