// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST mirror the manifest `default` values.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Id of the Hozelock hub (6 characters, printed on the Cloud Controller).
  hub_id: '',
  // Id of the controller on the hub: 0 for the first (and usually only) one.
  controller_id: 0,
  // Minutes of watering started from Gladys (switch, scene action default).
  water_duration: 10,
  // Seconds between two reads of the cloud. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

const toInt = (value, fallback) => {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    hub_id: String(raw.hub_id ?? DEFAULT_CONFIG.hub_id).trim(),
    controller_id: Math.max(0, toInt(raw.controller_id, DEFAULT_CONFIG.controller_id)),
    water_duration: Math.min(
      120,
      Math.max(1, toInt(raw.water_duration, DEFAULT_CONFIG.water_duration)),
    ),
    poll_frequency: toInt(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}

/** True when the user filled in the hub id. */
export function isConfigured(config) {
  return /^[A-Za-z0-9]{1,32}$/.test(config.hub_id);
}
