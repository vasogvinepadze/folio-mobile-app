export const PAGE_SIZE = 20;
export const TITLE_LIMIT = 120;
export const BODY_LIMIT = 20000;
const fields = 'id,title,body,created_at,updated_at';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function noteInput(title, body) {
  title = title.trim();
  if (!title) throw new Error('Give your note a title.');
  if ([...title].length > TITLE_LIMIT) throw new Error('Keep the title to 120 characters.');
  if ([...body].length > BODY_LIMIT) throw new Error('Keep the body to 20,000 characters.');
  return { title, body };
}

export async function readNote(client, owner, id) {
  if (!uuid.test(id)) throw new Error('This note is unavailable.');
  const { data, error } = await client.from('notes').select(fields)
    .eq('owner_id', owner).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('This note is unavailable.');
  return data;
}

export async function createNote(client, owner, id, title, body) {
  const draft = noteInput(title, body);
  const { data, error } = await client.from('notes').insert({ id, ...draft }).select('id').single();
  if (error?.code === '23505') {
    // A previous save may have committed before its response reached the device.
    const saved = await readNote(client, owner, id);
    if (saved.title === draft.title && saved.body === draft.body) return id;
    throw new Error('An earlier version was saved. Open it from your notebook.');
  }
  if (error) throw error;
  return data.id;
}

// Match the server timestamp verbatim to retain PostgreSQL's microsecond precision.
function matchVersion(query, owner, note) {
  return query.eq('owner_id', owner).eq('id', note.id).eq('updated_at', note.updated_at);
}

export async function updateNote(client, owner, note, title, body) {
  const draft = noteInput(title, body);
  const query = client.from('notes').update(draft);
  const { data, error } = await matchVersion(query, owner, note).select(fields).maybeSingle();
  if (error) throw error;
  if (data) return data;

  // A retry can arrive after a successful write whose response was lost.
  const latest = await readNote(client, owner, note.id);
  if (latest.title === draft.title && latest.body === draft.body) return latest;
  throw new Error('This note has changed. Your edits are still here. Reopen the note to see its latest version.');
}

export async function deleteNote(client, owner, note) {
  const query = client.from('notes').delete();
  const { data, error } = await matchVersion(query, owner, note).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('This note changed or is no longer available. Return to your notebook and reopen it.');
}

export async function listNotes(client, owner, after) {
  let query = client.from('notes').select('id,title,updated_at').eq('owner_id', owner)
    .order('updated_at', { ascending: false }).order('id', { ascending: false });
  if (after) {
    const { updated_at: stamp, id } = after;
    if (!uuid.test(id) || !/^[\dT:.+Z-]+$/.test(stamp)) throw new Error('Refresh your notebook.');
    query = query.or(`updated_at.lt.${stamp},and(updated_at.eq.${stamp},id.lt.${id})`);
  }
  const { data, error } = await query.limit(PAGE_SIZE + 1);
  if (error) throw error;
  return { notes: data.slice(0, PAGE_SIZE), hasMore: data.length > PAGE_SIZE };
}
