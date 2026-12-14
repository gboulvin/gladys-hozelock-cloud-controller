import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchStatus, pause, stopWatering, unpause, waterNow } from '../src/hozelock.js';
import { normalizeConfig } from '../src/config.js';
import { config, mockCloud } from './helpers.js';

test('fetchStatus reads the controller state', async (t) => {
  const cloud = mockCloud(t, { isWatering: true });
  const status = await fetchStatus(config);
  assert.equal(status.isWatering, true);
  assert.equal(status.name, 'Garden');
  assert.equal(status.nextWateringStart, 1_800_000_000_000);
  assert.equal(cloud.calls[0].url, 'https://hoz3.com/restful/support/hubs/A1B2C3/controllers/0');
});

test('commands send the controller id and the durations the API expects', async (t) => {
  const cloud = mockCloud(t);
  await waterNow(config, 10);
  await stopWatering(config);
  await pause(config, 2);
  await unpause(config);
  assert.deepEqual(
    cloud.calls.map((c) => [c.url.split('/actions/')[1], c.body]),
    [
      ['waterNow', { controllerIDs: [0], duration: 600_000 }],
      ['stopWatering', { controllerIDs: [0] }],
      ['pause', { controllerIDs: [0], duration: 2 }],
      ['unpause', { controllerIDs: [0] }],
    ],
  );
});

test('errors never carry the hub id', async (t) => {
  mockCloud(t, { fail: true });
  await assert.rejects(fetchStatus(config), (err) => {
    assert.match(err.message, /HTTP 500/);
    assert.ok(!err.message.includes('A1B2C3'));
    return true;
  });
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('connect ECONNREFUSED hoz3.com/hubs/A1B2C3');
  });
  await assert.rejects(fetchStatus(config), (err) => !err.message.includes('A1B2C3'));
});

test('a refused command (errorCode != 0) fails', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ errorCode: 5 }));
  await assert.rejects(stopWatering(config), /code 5/);
});

test('nothing is sent without a hub id', async (t) => {
  const cloud = mockCloud(t);
  await assert.rejects(fetchStatus(normalizeConfig()), /not configured/);
  assert.equal(cloud.calls.length, 0);
});
