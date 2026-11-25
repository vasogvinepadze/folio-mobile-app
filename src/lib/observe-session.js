export function observeSession(auth, publish) {
  let active = true;
  let changed = false;
  const { data: { subscription } } = auth.onAuthStateChange((event, session) => {
    if (!active || event === 'INITIAL_SESSION') return;
    changed = true;
    publish({ session, loading: false });
  });

  async function restore() {
    try {
      const { data, error } = await auth.getSession();
      if (error) throw error;
      if (active && !changed) publish({ session: data.session, loading: false });
    } catch {
      if (active && !changed) publish({ session: null, error: 'Could not restore your session.' });
    }
  }
  void restore();
  return () => {
    active = false;
    subscription.unsubscribe();
  };
}
