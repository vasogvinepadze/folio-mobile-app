import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { observeSession } from '../src/lib/observe-session.js';

function start() {
  const pending = Promise.withResolvers();
  const states = [];
  let emit;
  let subscribed = true;
  const stop = observeSession({
    getSession: () => pending.promise,
    onAuthStateChange: fn => {
      emit = fn;
      return { data: { subscription: { unsubscribe: () => { subscribed = false; } } } };
    },
  }, state => states.push(state));
  return { pending, states, emit, stop, subscribed: () => subscribed };
}

test('a restored session opens the notebook after initialization', async () => {
  const app = start();
  app.emit('INITIAL_SESSION', null);
  assert.equal(app.states.length, 0);
  const session = { user: { id: 'A' } };
  app.pending.resolve({ data: { session } });
  await setImmediate();
  assert.deepEqual(app.states, [{ session, loading: false }]);
});

test('sign-out invalidates an older in-flight restore', async () => {
  const app = start();
  app.emit('SIGNED_OUT', null);
  app.pending.resolve({ data: { session: { user: { id: 'A' } } } });
  await setImmediate();
  assert.deepEqual(app.states, [{ session: null, loading: false }]);
});

test('a storage or refresh error offers recovery without opening protected content', async () => {
  const app = start();
  app.pending.reject(new Error('unavailable'));
  await setImmediate();
  assert.equal(app.states[0].session, null);
  assert.match(app.states[0].error, /restore/);
});

test('unmount unsubscribes and ignores late authentication results', async () => {
  const app = start();
  app.stop();
  app.emit('SIGNED_IN', {});
  app.pending.resolve({ data: { session: {} } });
  await setImmediate();
  assert.equal(app.subscribed(), false);
  assert.deepEqual(app.states, []);
});
