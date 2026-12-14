import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({
    controller_id: '1',
    water_duration: '15',
    poll_frequency: '600',
  });
  assert.equal(config.controller_id, 1);
  assert.equal(config.water_duration, 15);
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig bounds the watering duration and falls back on garbage', () => {
  assert.equal(normalizeConfig({ water_duration: 9999 }).water_duration, 120);
  assert.equal(normalizeConfig({ water_duration: 0 }).water_duration, 1);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});

test('isConfigured needs a plausible hub id', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ hub_id: ' A1B2C3 ' })), true);
  assert.equal(isConfigured(normalizeConfig({ hub_id: '../x' })), false);
});
