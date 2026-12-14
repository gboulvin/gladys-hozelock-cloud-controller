// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and keyed by the same
// `key`. Fields arrive resolved; a thrown error fails THIS action only.
// Scene TRIGGERS are fired by the device (src/devices/controller.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { controller, runCommand } from './devices/controller.js';

const logger = createLogger({ name: 'scenes' });

function command(name, optionsOf = () => ({})) {
  return async (gladys, { fields, config }) => {
    logger.info(`Scene action ${name}`);
    if (fields.device !== controller.deviceExternalId(gladys, config)) {
      throw new Error('Unknown device');
    }
    await runCommand(gladys, config, name, optionsOf(fields, config));
    return { success: true };
  };
}

export const SCENE_ACTIONS = {
  water_now: command('water_now', (fields, config) => ({
    minutes: Number(fields.minutes) > 0 ? Number(fields.minutes) : config.water_duration,
  })),
  stop_watering: command('stop_watering'),
  pause_schedule: command('pause', (fields) => ({
    days: Number(fields.days) > 0 ? Number(fields.days) : undefined,
  })),
  resume_schedule: command('unpause'),
};
