import test from 'node:test';
import assert from 'node:assert/strict';
import { ProfileConflict, readProfile, saveProfile, validateDisplayName } from '../src/lib/profiles.js';

// Record the PostgREST requests. Policy enforcement is tested separately in SQL.
function profileClient(...responses) {
  const calls = [];
  return { calls, from(table) {
    assert.equal(table, 'profiles');
    const query = {};
    for (const method of ['select', 'insert', 'update', 'eq']) {
      query[method] = (...args) => { calls.push([method, ...args]); return query; };
    }
    query.single = query.maybeSingle = async () => {
      assert.ok(responses.length, 'Unexpected extra request');
      return responses.shift();
    };
    return query;
  } };
}

const row = name => ({ data: { display_name: name } });

test('preserves Georgian, accents and spaces while trimming surrounding whitespace', () => {
  assert.equal(validateDisplayName('  გიორგი ბერიძე  '), 'გიორგი ბერიძე');
  assert.equal(validateDisplayName('Zoë 李'), 'Zoë 李');
});

test('validates 1–80 Unicode code points including supplementary characters', () => {
  assert.equal(validateDisplayName('ა'), 'ა');
  assert.equal(validateDisplayName('🌿'.repeat(80)), '🌿'.repeat(80));
  for (const invalid of ['   ', '🌿'.repeat(81), 'a\nb', 'a\u0000b']) {
    assert.throws(() => validateDisplayName(invalid), /characters|line breaks/);
  }
});

test('invalid saves never reach the database', async () => {
  const client = profileClient();
  await assert.rejects(saveProfile(client, 'A', null, ' '), /1 and 80/);
  assert.deepEqual(client.calls, []);
});

test('reads only the current account and distinguishes missing rows from failures', async () => {
  const error = new Error('Offline');
  const client = profileClient({ data: null }, { error }, row('ნინო'));
  assert.equal(await readProfile(client, 'A'), null);
  await assert.rejects(readProfile(client, 'A'), error);
  assert.equal(await readProfile(client, 'A'), 'ნინო');
  assert.deepEqual(client.calls.slice(0, 2), [['select', 'display_name'], ['eq', 'user_id', 'A']]);
});

test('first save leaves ownership to the database default', async () => {
  const client = profileClient(row('ნინო'));
  assert.equal(await saveProfile(client, 'A', null, ' ნინო '), 'ნინო');
  assert.deepEqual(client.calls, [['insert', { display_name: 'ნინო' }], ['select', 'display_name']]);
});

test('concurrent first saves keep the winner and report the stored name to the loser', async () => {
  const client = profileClient(row('ნინო'), { error: { code: '23505' } }, row('ნინო'));
  const [winner, loser] = await Promise.allSettled([
    saveProfile(client, 'A', null, 'ნინო'),
    saveProfile(client, 'A', null, 'თამარ'),
  ]);
  assert.equal(winner.value, 'ნინო');
  assert.ok(loser.reason instanceof ProfileConflict);
  assert.equal(loser.reason.savedName, 'ნინო');
  assert.deepEqual(client.calls.map(([method]) => method), ['insert', 'select', 'insert', 'select', 'select', 'eq']);
});

test('a first-save retry after a lost response recognizes the same persisted name', async () => {
  const client = profileClient({ error: { code: '23505' } }, row('თამარ'));
  assert.equal(await saveProfile(client, 'A', null, 'თამარ'), 'თამარ');
});

test('editing compares both user ID and the previously loaded display name', async () => {
  const client = profileClient(row('Ana'));
  assert.equal(await saveProfile(client, 'A', 'Anne', 'Ana'), 'Ana');
  assert.deepEqual(client.calls, [
    ['update', { display_name: 'Ana' }], ['eq', 'user_id', 'A'],
    ['eq', 'display_name', 'Anne'], ['select', 'display_name'],
  ]);
});

test('stale edits cannot silently overwrite newer names', async () => {
  const client = profileClient({ data: null }, row('Newer'));
  await assert.rejects(saveProfile(client, 'A', 'Earlier', 'Draft'),
    error => error instanceof ProfileConflict && error.savedName === 'Newer');
  assert.equal(client.calls.filter(([method]) => method === 'update').length, 1);
});

test('write and conflict-read failures propagate without implicit retries', async () => {
  const error = new Error('Connection unavailable');
  for (const baseline of [null, 'Old name']) {
    await assert.rejects(saveProfile(profileClient({ error }), 'A', baseline, 'Draft'), error);
  }
  await assert.rejects(saveProfile(profileClient({ error: { code: '23505' } }, { error }), 'A', null, 'Draft'), error);
});
