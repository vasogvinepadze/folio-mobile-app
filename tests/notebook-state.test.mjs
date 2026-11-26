import assert from 'node:assert/strict';
import test from 'node:test';
import { initialNotebook, notebookReducer } from '../src/lib/notebook-state.js';

function receive(state, notes, hasMore = false) {
  return notebookReducer(state, { type: 'received', page: { notes, hasMore } });
}

test('returning to the dashboard keeps the current rows until the newly ordered page arrives', () => {
  const first = { id: 'a', title: 'First note' };
  const second = { id: 'b', title: 'Second note' };
  const loaded = receive(initialNotebook, [first, second], true);
  const returning = notebookReducer(loaded, { type: 'reload' });
  assert.equal(returning.phase, 'background');
  assert.equal(returning.notes, loaded.notes);
  assert.equal(returning.hasMore, true);

  const edited = { ...second, title: 'Edited note' };
  const updated = receive(returning, [edited, first]);
  assert.deepEqual(updated.notes, [edited, first]);
  assert.equal(updated.phase, 'ready');
});

test('the first load shows loading and refocusing an empty notebook stays silent', () => {
  const opening = notebookReducer(initialNotebook, { type: 'reload' });
  assert.equal(opening.phase, 'loading');
  const empty = receive(opening, []);
  const returning = notebookReducer(empty, { type: 'reload' });
  assert.equal(returning.phase, 'background');
  assert.equal(returning.notes, empty.notes);
});

test('a user pull activates the refresh indicator and leaving the screen clears it', () => {
  const loaded = receive(initialNotebook, [{ id: 'a' }]);
  const refreshing = notebookReducer(loaded, { type: 'pull' });
  assert.equal(refreshing.phase, 'refreshing');
  assert.equal(refreshing.notes, loaded.notes);
  assert.equal(receive(refreshing, []).phase, 'ready');
  const blurred = notebookReducer(refreshing, { type: 'cancelled' });
  assert.equal(blurred.phase, 'ready');
  assert.equal(notebookReducer(blurred, { type: 'reload' }).phase, 'background');
});

test('an unsuccessful refresh retains the page and a retry clears the error on success', () => {
  const loaded = receive(initialNotebook, [{ id: 'a' }], true);
  const refreshing = notebookReducer(loaded, { type: 'pull' });
  const failed = notebookReducer(refreshing, { type: 'failed', error: 'Connection lost' });
  assert.deepEqual(failed, { ...loaded, error: 'Connection lost' });
  const retry = notebookReducer(failed, { type: 'reload' });
  assert.equal(retry.phase, 'background');
  assert.equal(receive(retry, loaded.notes).error, '');
});

test('loading more appends the server page in order without starting pull-to-refresh', () => {
  const loaded = receive(initialNotebook, [{ id: 'a' }], true);
  const paging = notebookReducer(loaded, { type: 'more' });
  assert.equal(paging.phase, 'more');
  const updated = receive(paging, [{ id: 'b' }, { id: 'c' }]);
  assert.deepEqual(updated.notes.map(note => note.id), ['a', 'b', 'c']);
  assert.equal(updated.hasMore, false);
});
