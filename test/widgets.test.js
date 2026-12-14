import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { CONTROLLER_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { config, mockCloud } from './helpers.js';

const gladys = createFakeGladys();
const widget = WIDGETS[CONTROLLER_STATUS_WIDGET];
const getContent = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

test('the content is valid, whatever the cloud state', async (t) => {
  const cloud = mockCloud(t, { isWatering: true });
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  cloud.state.fail = true;
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
  assert.deepEqual(validateWidgetContent(await getContent(normalizeConfig())), []);
});

test('the live tile references a published feature', async (t) => {
  mockCloud(t);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('every button is handled and answers a short multi-language toast', async (t) => {
  const cloud = mockCloud(t);
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  assert.equal(buttons.length, 2);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, { actionKey: action.key, params: {}, config });
    for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang].length <= 200);
  }
  assert.deepEqual(
    cloud.calls.filter((c) => c.method === 'POST').map((c) => c.url.split('/').at(-1)),
    ['waterNow', 'stopWatering'],
  );
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
