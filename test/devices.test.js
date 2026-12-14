import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { controller, FEATURE, resetTransitions } from '../src/devices/controller.js';
import { normalizeConfig } from '../src/config.js';
import { config, mockCloud } from './helpers.js';

const idsOf = (gladys) => gladys.externalIds('controller', 'A1B2C3-0');
const lastState = (gladys, key) =>
  gladys.fake.states
    .filter((s) => s.device_feature_external_id === idsOf(gladys).feature(key))
    .at(-1)?.state;

test('nothing is discovered until the hub id is filled in', () => {
  assert.deepEqual(buildDiscoveredDevices(createFakeGladys(), normalizeConfig()), []);
});

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(createFakeGladys(), config)) {
    for (const f of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(f[column], undefined, `${f.external_id} lacks ${column}`);
      }
      assert.ok(f.min <= f.max);
    }
  }
});

test('the external id is built from the hub and controller ids', () => {
  const gladys = createFakeGladys();
  assert.equal(controller.deviceExternalId(gladys, config), idsOf(gladys).device);
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(findBlueprintByDevice(gladys, device, config), controller);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'x' }, config), undefined);
});

test('the poll publishes the states, and fires a trigger on each transition only', async (t) => {
  resetTransitions();
  const gladys = createFakeGladys();
  const cloud = mockCloud(t);
  await controller.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read is not a change');
  assert.equal(lastState(gladys, FEATURE.WATERING), 0);

  cloud.state.isWatering = true;
  await controller.onPoll(gladys, config);
  await controller.onPoll(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    ['watering_started'],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.device, idsOf(gladys).device);
  assert.equal(gladys.fake.sceneEvents[0].data.controller, 'Garden');
  assert.equal(lastState(gladys, FEATURE.WATERING), 1);

  cloud.state.isWatering = false;
  cloud.state.isPaused = true;
  await controller.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.at(-1).key, 'watering_stopped');
  assert.equal(lastState(gladys, FEATURE.PAUSED), 1);
});

test('the switches send the commands and publish the new state, with no trigger', async (t) => {
  resetTransitions();
  const gladys = createFakeGladys();
  const cloud = mockCloud(t);
  await controller.onPoll(gladys, config);
  const feature = (key) => ({ external_id: idsOf(gladys).feature(key) });

  await controller.onSetValue(gladys, { feature: feature(FEATURE.WATERING), value: 1, config });
  assert.equal(cloud.calls.at(-1).body.duration, 10 * 60_000);
  assert.equal(lastState(gladys, FEATURE.WATERING), 1);
  cloud.state.isWatering = true;
  await controller.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'a self-made change fires no trigger');

  await controller.onSetValue(gladys, { feature: feature(FEATURE.WATERING), value: 0, config });
  assert.ok(cloud.calls.at(-1).url.endsWith('/stopWatering'));
  await controller.onSetValue(gladys, { feature: feature(FEATURE.PAUSED), value: 1, config });
  assert.ok(cloud.calls.at(-1).url.endsWith('/pause'));
  assert.equal(lastState(gladys, FEATURE.PAUSED), 1);
  await controller.onSetValue(gladys, { feature: feature(FEATURE.PAUSED), value: 0, config });
  assert.ok(cloud.calls.at(-1).url.endsWith('/unpause'));
  await assert.rejects(
    controller.onSetValue(gladys, { feature: { external_id: 'nope' }, value: 1, config }),
    /Unknown feature/,
  );
});

test('a failing cloud makes the command fail and publishes nothing', async (t) => {
  const gladys = createFakeGladys();
  mockCloud(t, { fail: true });
  await assert.rejects(
    controller.onSetValue(gladys, {
      feature: { external_id: idsOf(gladys).feature(FEATURE.WATERING) },
      value: 1,
      config,
    }),
  );
  assert.equal(gladys.fake.states.length, 0);
});

test('the poller applies the refresh interval and retries a failed read', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  resetTransitions();
  const gladys = createFakeGladys();
  const cloud = mockCloud(t, { fail: true });
  const device = { external_id: idsOf(gladys).device };
  const poll = createPoller();
  const cfg = normalizeConfig({ hub_id: 'A1B2C3', poll_frequency: 300 });

  await assert.rejects(poll(gladys, device, cfg));
  cloud.state.fail = false;
  assert.equal(await poll(gladys, device, cfg), true, 'retried right away');
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, device, cfg), false, 'not due');
  t.mock.timers.tick(250_000);
  assert.equal(await poll(gladys, device, cfg), true, 'due within the tolerance');
});

test('the poller does nothing without a hub id or for an unknown device', async (t) => {
  const gladys = createFakeGladys();
  const cloud = mockCloud(t);
  const poll = createPoller();
  assert.equal(await poll(gladys, { external_id: idsOf(gladys).device }, normalizeConfig()), false);
  assert.equal(await poll(gladys, { external_id: 'x' }, config), false);
  assert.equal(cloud.calls.length, 0);
});

test('the test_connection action answers in four languages', async (t) => {
  const gladys = createFakeGladys();
  const cloud = mockCloud(t);
  for (const ok of [true, false]) {
    cloud.state.fail = !ok;
    const message = await controller.actions.test_connection(gladys, { config });
    for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang], lang);
    assert.equal(message.en.startsWith('Connected'), ok);
    assert.ok(!JSON.stringify(message).includes('A1B2C3'));
  }
});
