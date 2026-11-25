export function validateDisplayName(value) {
  const name = value.trim();
  const characters = Array.from(name);
  if (!characters.length || characters.length > 80) {
    throw new Error('Enter a display name between 1 and 80 characters.');
  }
  if (characters.some(character => {
    const code = character.codePointAt(0);
    return code < 32 || (code >= 127 && code <= 159);
  })) {
    throw new Error('Remove line breaks or control characters from your name.');
  }
  return name;
}

export async function readProfile(client, userId) {
  const { data, error } = await client.from('profiles').select('display_name')
    .eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data?.display_name ?? null;
}

export class ProfileConflict extends Error {
  constructor(savedName) {
    super('Your profile changed on another device.');
    this.savedName = savedName;
  }
}

export async function saveProfile(client, userId, previousName, value) {
  const name = validateDisplayName(value);
  const row = { display_name: name };
  if (previousName === null) {
    // The database assigns user_id. A competing first save must never become an update.
    const { data, error } = await client.from('profiles').insert(row).select('display_name').single();
    if (!error) return data.display_name;
    if (error.code !== '23505') throw error;
  } else {
    const { data, error } = await client.from('profiles').update(row)
      .eq('user_id', userId).eq('display_name', previousName).select('display_name').maybeSingle();
    if (error) throw error;
    if (data) return data.display_name;
  }

  // Also handles a committed save whose response was lost in transit.
  const savedName = await readProfile(client, userId);
  if (savedName === name) return savedName;
  throw new ProfileConflict(savedName);
}
