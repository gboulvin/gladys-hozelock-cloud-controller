// -----------------------------------------------------------------------------
// Device type: HOZELOCK CLOUD CONTROLLER (watering timer).
//
// One device per configured controller, with two controllable features:
//   - watering: on = water now for the configured duration, off = stop;
//   - paused:   on = pause the schedule (for the configured days), off = resume.
// The cloud has no push channel: the state is polled, and the transitions seen
// by the poll fire the `watering_started` / `watering_stopped` scene triggers.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchStatus, pause, stopWatering, unpause, waterNow } from '../hozelock.js';

const DEVICE_TYPE = 'controller';
const logger = createLogger({ name: DEVICE_TYPE });

export const FEATURE = { WATERING: 'watering', PAUSED: 'paused' };

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const WATERING_STARTED_TRIGGER = 'watering_started';
export const WATERING_STOPPED_TRIGGER = 'watering_stopped';

// The cloud answers late: the state is re-sent every 30 minutes even if unchanged.
const HEARTBEAT_MS = 30 * 60 * 1000;
// Days a pause lasts when started from the switch.
export const DEFAULT_PAUSE_DAYS = 1;

// Last watering state seen, per device: a scene trigger is fired on a change only.
const lastWatering = new Map();

const idsOf = (gladys, config) =>
  gladys.externalIds(DEVICE_TYPE, `${config.hub_id}-${config.controller_id}`);

export const controller = {
  key: DEVICE_TYPE,
  sceneTriggers: [WATERING_STARTED_TRIGGER, WATERING_STOPPED_TRIGGER],

  deviceExternalId(gladys, config) {
    return idsOf(gladys, config).device;
  },

  buildDevice(gladys, config) {
    const ids = idsOf(gladys, config);
    const feature = (name, key, category) => ({
      name,
      external_id: ids.feature(key),
      category,
      type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
      min: 0,
      max: 1,
      read_only: false,
      has_feedback: true,
      keep_history: true,
    });
    return {
      name: 'Hozelock Cloud Controller',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        feature('Watering', FEATURE.WATERING, DEVICE_FEATURE_CATEGORIES.SWITCH),
        feature('Schedule paused', FEATURE.PAUSED, DEVICE_FEATURE_CATEGORIES.SWITCH),
      ],
    };
  },

  async onPoll(gladys, config) {
    const status = await fetchStatus(config);
    await publishStatus(gladys, config, status);
    return status;
  },

  async onSetValue(gladys, { feature, value, config }) {
    const ids = idsOf(gladys, config);
    const on = value === 1;
    if (feature.external_id === ids.feature(FEATURE.WATERING)) {
      await runCommand(gladys, config, on ? 'water_now' : 'stop_watering');
    } else if (feature.external_id === ids.feature(FEATURE.PAUSED)) {
      await runCommand(gladys, config, on ? 'pause' : 'unpause');
    } else {
      throw new Error(`Unknown feature ${feature.external_id}`);
    }
  },

  actions: {
    // Button of the Configuration screen: check the hub id.
    async test_connection(gladys, { config }) {
      try {
        const status = await fetchStatus(config);
        return {
          en: `Connected: controller "${status.name}" found.`,
          fr: `Connecté : programmateur « ${status.name} » trouvé.`,
          de: `Verbunden: Steuerung „${status.name}“ gefunden.`,
          es: `Conectado: controlador «${status.name}» encontrado.`,
        };
      } catch (err) {
        return {
          en: `Connection failed: ${err.message}`,
          fr: `Échec de la connexion : ${err.message}`,
          de: `Verbindung fehlgeschlagen: ${err.message}`,
          es: `Error de conexión: ${err.message}`,
        };
      }
    },
  },
};

/**
 * Publish the states read from the cloud and fire the scene triggers for the
 * watering transitions seen since the previous read.
 */
export async function publishStatus(gladys, config, status) {
  const ids = idsOf(gladys, config);
  await gladys.publishChangedStates(
    [
      {
        device_feature_external_id: ids.feature(FEATURE.WATERING),
        state: status.isWatering ? 1 : 0,
      },
      { device_feature_external_id: ids.feature(FEATURE.PAUSED), state: status.isPaused ? 1 : 0 },
    ],
    { heartbeat: HEARTBEAT_MS },
  );
  const before = lastWatering.get(ids.device);
  lastWatering.set(ids.device, status.isWatering);
  // First read after a start: no known "before", so no event (not a real change).
  if (before === undefined || before === status.isWatering) return;
  // One event per TRANSITION, `data` flat and limited to the declared keys.
  await gladys.publishSceneEvent(
    status.isWatering ? WATERING_STARTED_TRIGGER : WATERING_STOPPED_TRIGGER,
    { device: ids.device, controller: status.name },
  );
}

/**
 * Run a command on the cloud, then reflect it in the published states. Used by
 * the switch, the scene actions and the widget buttons.
 * The new state is recorded as "already seen" so that the poll does not fire a
 * scene trigger for a change a scene made itself (a scene bound to it would loop).
 * @param {'water_now'|'stop_watering'|'pause'|'unpause'} command
 */
export async function runCommand(gladys, config, command, { minutes, days } = {}) {
  const ids = idsOf(gladys, config);
  logger.info(`Command ${command}`);
  const states = [];
  if (command === 'water_now') {
    await waterNow(config, minutes ?? config.water_duration);
    states.push([FEATURE.WATERING, 1]);
  } else if (command === 'stop_watering') {
    await stopWatering(config);
    states.push([FEATURE.WATERING, 0]);
  } else if (command === 'pause') {
    await pause(config, days ?? DEFAULT_PAUSE_DAYS);
    states.push([FEATURE.PAUSED, 1]);
  } else if (command === 'unpause') {
    await unpause(config);
    states.push([FEATURE.PAUSED, 0]);
  } else {
    throw new Error(`Unknown command ${command}`);
  }
  for (const [key, state] of states) {
    if (key === FEATURE.WATERING) lastWatering.set(ids.device, state === 1);
    await gladys.publishState(ids.feature(key), state);
  }
}

/** Forget the transitions memory (tests). */
export function resetTransitions() {
  lastWatering.clear();
}
