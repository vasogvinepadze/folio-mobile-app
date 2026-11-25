import test from 'node:test';
import assert from 'node:assert/strict';
import { createNote, deleteNote, listNotes, noteInput, PAGE_SIZE, readNote, updateNote } from '../src/lib/notes.js';

const id = '00112233-4455-6677-8899-aabbccddeeff';
const owner = '10112233-4455-6677-8899-aabbccddeeff';
const note = { id, title: 'First idea', body: 'Keep this line.\nAnd this one.', created_at: '2026-11-24T12:34:56+00:00', updated_at: '2026-11-25T12:34:56.000001+00:00' };

// Capture the public PostgREST builder contract; database policies run separately in SQL.
function clientWith(...responses) {
  const calls = [];
  return { calls, from(table) {
    assert.equal(table, 'notes');
    const builder = {};
    for (const method of ['insert', 'update', 'delete', 'select', 'eq', 'or', 'order']) {
      builder[method] = (...args) => { calls.push([method, ...args]); return builder; };
    }
    for (const method of ['limit', 'single', 'maybeSingle']) {
      builder[method] = (...args) => { calls.push([method, ...args]); return Promise.resolve(responses.shift()); };
    }
    return builder;
  } };
}

test('note validation preserves multiline text, trims titles, and allows empty bodies', () => {
  assert.deepEqual(noteInput('  First idea ', note.body), { title: note.title, body: note.body });
  assert.equal(noteInput('Title', '').body, '');
  assert.throws(() => noteInput('\t \n', ''), /title/);
});

test('length limits count Unicode code points like PostgreSQL', () => {
  assert.doesNotThrow(() => noteInput('📒'.repeat(120), 'a'.repeat(20000)));
  assert.throws(() => noteInput('📒'.repeat(121), ''), /120/);
  assert.throws(() => noteInput('Title', 'a'.repeat(20001)), /20,000/);
});

test('save uses a stable ID and database-assigned ownership', async () => {
  const client = clientWith({ data: { id } });
  assert.equal(await createNote(client, owner, id, ' First idea ', note.body), id);
  assert.deepEqual(client.calls[0], ['insert', { id, title: note.title, body: note.body }]);
});

test('reopening a note requires both its ID and the current account', async () => {
  const client = clientWith({ data: note });
  assert.deepEqual(await readNote(client, owner, id), note);
  assert.deepEqual(client.calls.slice(1), [['eq', 'owner_id', owner], ['eq', 'id', id], ['maybeSingle']]);
});

test('missing and malformed note links surface a recoverable error', async () => {
  await assert.rejects(readNote(clientWith(), owner, 'invalid'), /unavailable/);
  await assert.rejects(readNote(clientWith({ data: null }), owner, id), /unavailable/);
});

test('retry after a lost save response reopens the existing matching draft', async () => {
  const client = clientWith({ error: { code: '23505' } }, { data: note });
  assert.equal(await createNote(client, owner, id, note.title, note.body), id);
});

test('a conflicting retry cannot silently discard new text', async () => {
  const client = clientWith({ error: { code: '23505' } }, { data: note });
  await assert.rejects(createNote(client, owner, id, note.title, 'Changed'), /earlier version/);
});

test('list uses bounded pages and stable ordering when timestamps match', async () => {
  const client = clientWith({ data: Array(PAGE_SIZE + 1).fill(note) });
  const page = await listNotes(client, owner);
  assert.equal(page.notes.length, PAGE_SIZE);
  assert.equal(page.hasMore, true);
  assert.deepEqual(client.calls.slice(1), [
    ['eq', 'owner_id', owner], ['order', 'updated_at', { ascending: false }],
    ['order', 'id', { ascending: false }], ['limit', PAGE_SIZE + 1],
  ]);
});

test('the next page resumes after the exact timestamp and ID', async () => {
  const client = clientWith({ data: [] });
  assert.deepEqual(await listNotes(client, owner, note), { notes: [], hasMore: false });
  assert.deepEqual(client.calls.at(-2), ['or', `updated_at.lt.${note.updated_at},and(updated_at.eq.${note.updated_at},id.lt.${id})`]);
});

test('invalid cursors and database errors surface to the caller', async () => {
  await assert.rejects(listNotes(clientWith(), owner, { ...note, updated_at: 'invalid' }), /Refresh/);
  const failure = new Error('Service unavailable');
  await assert.rejects(listNotes(clientWith({ error: failure }), owner), failure);
  await assert.rejects(createNote(clientWith({ error: failure }), owner, id, 'Title', ''), failure);
});

const revisionFilters = [
  ['eq', 'owner_id', owner], ['eq', 'id', id], ['eq', 'updated_at', note.updated_at],
];

test('edit writes only title and body to the owner’s exact loaded revision', async () => {
  const updated = { ...note, title: 'Second idea', body: '', updated_at: '2026-11-26T12:00:00Z' };
  const client = clientWith({ data: updated });
  assert.deepEqual(await updateNote(client, owner, note, ' Second idea ', ''), updated);
  assert.deepEqual(client.calls, [
    ['update', { title: 'Second idea', body: '' }], ...revisionFilters,
    ['select', 'id,title,body,created_at,updated_at'], ['maybeSingle'],
  ]);
});

test('invalid edits fail before issuing a query', async () => {
  const client = clientWith();
  await assert.rejects(updateNote(client, owner, note, '  ', 'text'), /title/);
  assert.equal(client.calls.length, 0);
});

test('failed saves propagate and the same edited draft can be retried', async () => {
  const draft = Object.freeze({ title: 'Revised', body: 'Unsaved text' });
  const failure = new TypeError('Network request failed');
  const updated = { ...note, ...draft, updated_at: '2026-11-26T10:00:00Z' };
  const client = clientWith({ error: failure }, { data: updated });
  const save = () => updateNote(client, owner, note, draft.title, draft.body);
  await assert.rejects(save(), failure);
  assert.deepEqual(await save(), updated);
  assert.deepEqual(client.calls.filter(([method]) => method === 'update'), [
    ['update', draft], ['update', draft],
  ]);
});

test('retry after a lost edit response recognizes matching persisted content', async () => {
  const updated = { ...note, title: 'Changed', updated_at: '2026-11-26T10:00:00Z' };
  const client = clientWith({ data: null }, { data: updated });
  assert.deepEqual(await updateNote(client, owner, note, updated.title, updated.body), updated);
  assert.deepEqual(client.calls.slice(-3), [['eq', 'owner_id', owner], ['eq', 'id', id], ['maybeSingle']]);
});

test('an edit conflict retains the newer database version', async () => {
  const client = clientWith({ data: null }, { data: { ...note, title: 'Other device' } });
  await assert.rejects(updateNote(client, owner, note, 'My edits', note.body), /has changed/);
  assert.equal(client.calls.filter(([method]) => method === 'update').length, 1);
});

test('an inaccessible note cannot produce edit success', async () => {
  const client = clientWith({ data: null }, { data: null });
  await assert.rejects(updateNote(client, owner, note, 'Mine', ''), /unavailable/);
});

test('delete targets the exact owned revision and confirms the affected row', async () => {
  const client = clientWith({ data: { id } });
  await deleteNote(client, owner, note);
  assert.deepEqual(client.calls, [['delete'], ...revisionFilters, ['select', 'id'], ['maybeSingle']]);
});

test('an inaccessible, missing or newer note cannot produce delete success', async () => {
  await assert.rejects(deleteNote(clientWith({ data: null }), owner, note), /no longer available/);
});

test('delete propagates request failures and permits retry', async () => {
  const failure = new Error('Connection lost');
  const client = clientWith({ error: failure }, { data: { id } });
  await assert.rejects(deleteNote(client, owner, note), failure);
  await deleteNote(client, owner, note);
});
