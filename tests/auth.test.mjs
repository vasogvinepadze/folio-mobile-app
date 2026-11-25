import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmUrl, credentials, errorText, submitCredentials } from '../src/lib/auth.js';
import { readConfig } from '../src/lib/config.js';

test('the mobile client accepts a secure origin and public key', () => {
  assert.deepEqual(readConfig('https://example.test/', 'sb_publishable_fixture'), {
    url: 'https://example.test', key: 'sb_publishable_fixture',
  });
});

test('incomplete settings, credentials in URLs, and private keys fail closed', () => {
  for (const url of [undefined, '', 'http://example.test', 'https://me@example.test', 'https://example.test/api']) {
    assert.equal(readConfig(url, 'sb_publishable_fixture'), null);
  }
  for (const key of ['', undefined, 'sb_secret_fixture', 'example.jwt.fixture']) {
    assert.equal(readConfig('https://example.test', key), null);
  }
});

test('bad credentials fail before Auth is called', async () => {
  await assert.rejects(submitCredentials({}, 'someone', 'password', true), /email/);
  assert.throws(() => credentials('a@b.test', '', false), /password/);
  assert.throws(() => credentials('a@b.test', 'short', true), /8 characters/);
});

test('login normalizes email but preserves every password character', async () => {
  const auth = { signInWithPassword: async input => {
    assert.deepEqual(input, { email: 'alice@example.test', password: ' abc ' });
    return { data: { session: {} } };
  } };
  assert.equal(await submitCredentials(auth, ' alice@example.test ', ' abc ', false), 'signed-in');
});

test('registration sets the confirmation redirect and handles pending confirmation', async () => {
  const auth = { signUp: async input => {
    assert.equal(input.options.emailRedirectTo, confirmUrl);
    return { data: { session: null } };
  } };
  assert.equal(await submitCredentials(auth, 'a@b.test', 'passphrase', true), 'confirm');
});

test('registration also handles an immediately issued session', async () => {
  const auth = { signUp: async () => ({ data: { session: {} } }) };
  assert.equal(await submitCredentials(auth, 'a@b.test', 'passphrase', true), 'signed-in');
});

test('failed authentication and network errors produce actionable messages', async () => {
  const auth = { signInWithPassword: async () => ({ error: new Error('Invalid credentials') }) };
  await assert.rejects(submitCredentials(auth, 'a@b.test', 'password', false), /Invalid credentials/);
  assert.match(errorText(new TypeError('Failed to fetch')), /connection/);
  assert.equal(errorText(null, 'Try again'), 'Try again');
});
