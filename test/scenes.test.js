import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { controller } from '../src/devices/controller.js';
import { config, mockCloud } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const gladys = createFakeGladys();
const device = controller.deviceExternalId(gladys, config);
const last = (cloud) => cloud.calls.at(-1);

test('water_now uses the given minutes, else the configured duration', async (t) => {
  const cloud = mockCloud(t);
  assert.deepEqual(
    await SCENE_ACTIONS.water_now(gladys, { fields: { device, minutes: 5 }, config }),
    {
      success: true,
    },
  );
  assert.equal(last(cloud).body.duration, 5 * 60_000);
  await SCENE_ACTIONS.water_now(gladys, { fields: { device }, config });
  assert.equal(last(cloud).body.duration, 10 * 60_000);
});

test('stop, pause and resume reach the cloud', async (t) => {
  const cloud = mockCloud(t);
  await SCENE_ACTIONS.stop_watering(gladys, { fields: { device }, config });
  assert.ok(last(cloud).url.endsWith('/stopWatering'));
  await SCENE_ACTIONS.pause_schedule(gladys, { fields: { device, days: 3 }, config });
  assert.equal(last(cloud).body.duration, 3);
  await SCENE_ACTIONS.pause_schedule(gladys, { fields: { device }, config });
  assert.equal(last(cloud).body.duration, 1);
  await SCENE_ACTIONS.resume_schedule(gladys, { fields: { device }, config });
  assert.ok(last(cloud).url.endsWith('/unpause'));
});

test('an action on another device fails without touching the cloud', async (t) => {
  const cloud = mockCloud(t);
  await assert.rejects(
    SCENE_ACTIONS.water_now(gladys, { fields: { device: 'other' }, config }),
    /Unknown device/,
  );
  assert.equal(cloud.calls.length, 0);
});

test('a cloud failure fails the action', async (t) => {
  mockCloud(t, { fail: true });
  await assert.rejects(SCENE_ACTIONS.stop_watering(gladys, { fields: { device }, config }));
});

test('every output the handlers return is declared in the manifest', async (t) => {
  mockCloud(t);
  for (const action of manifest.scene_actions) {
    const result = await SCENE_ACTIONS[action.key](gladys, { fields: { device }, config });
    for (const key of Object.keys(result)) {
      assert.ok(
        action.outputs.some((o) => o.key === key),
        `${action.key}.${key} undeclared`,
      );
    }
  }
});

test('the event data only carries declared keys', async (t) => {
  const { resetTransitions } = await import('../src/devices/controller.js');
  resetTransitions();
  const fresh = createFakeGladys();
  const cloud = mockCloud(t);
  await controller.onPoll(fresh, config);
  cloud.state.isWatering = true;
  await controller.onPoll(fresh, config);
  const trigger = manifest.scene_triggers.find((tr) => tr.key === 'watering_started');
  const allowed = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const key of Object.keys(fresh.fake.sceneEvents[0].data)) {
    assert.ok(allowed.includes(key), `${key} would be dropped by the core`);
  }
});
