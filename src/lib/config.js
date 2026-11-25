export function readConfig(url, key) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password ||
        parsed.pathname !== '/' || parsed.search || parsed.hash) return null;
    if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key ?? '')) return null;
    return { url: parsed.origin, key };
  } catch {
    return null;
  }
}
