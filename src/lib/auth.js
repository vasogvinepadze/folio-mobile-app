export const confirmUrl = 'folionotes://auth/confirm';

export function credentials(email, password, registering) {
  email = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  if (!password) throw new Error('Enter your password.');
  if (registering && password.length < 8) throw new Error('Use at least 8 characters for your password.');
  return { email, password };
}

export async function submitCredentials(auth, email, password, registering) {
  const input = credentials(email, password, registering);
  const { data, error } = registering
    ? await auth.signUp({ ...input, options: { emailRedirectTo: confirmUrl } })
    : await auth.signInWithPassword(input);
  if (error) throw error;
  return registering && !data.session ? 'confirm' : 'signed-in';
}

export function errorText(error, fallback) {
  if (error instanceof TypeError || /network request failed|failed to fetch/i.test(error?.message ?? '')) {
    return 'Check your connection and try again.';
  }
  return error?.message || fallback;
}
