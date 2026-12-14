// -----------------------------------------------------------------------------
// Client of the Hozelock Cloud Controller cloud API.
//
// This API is NOT official: it is the one the Hozelock app uses, documented by
// the community (https://github.com/lacion/HozelockAPI). It has no
// authentication: the hub id in the URL is the only credential, so it is never
// logged and only sent over HTTPS. Durations travel in milliseconds, except
// the pause, in days.
// -----------------------------------------------------------------------------

import { isConfigured } from './config.js';

export const BASE_URL = 'https://hoz3.com/restful/support/hubs';
const REQUEST_TIMEOUT_MS = 10_000;
const MINUTE_MS = 60_000;

export class HozelockError extends Error {}

function hubUrl(config, path) {
  if (!isConfigured(config)) {
    throw new HozelockError('The hub id is not configured');
  }
  return `${BASE_URL}/${encodeURIComponent(config.hub_id)}/${path}`;
}

async function request(config, method, path, body, fetchImpl = globalThis.fetch) {
  let response;
  try {
    response = await fetchImpl(hubUrl(config, path), {
      method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof HozelockError) throw err;
    // Never forward err.message verbatim: it can embed the URL, hence the hub id.
    throw new HozelockError(`Hozelock cloud unreachable (${err.name})`);
  }
  if (!response.ok) {
    throw new HozelockError(`Hozelock cloud answered HTTP ${response.status}`);
  }
  const json = await response.json();
  if (json && json.errorCode !== undefined && json.errorCode !== 0) {
    throw new HozelockError(`Hozelock cloud refused the command (code ${json.errorCode})`);
  }
  return json;
}

/**
 * Read the status of a controller.
 * @returns {Promise<{name: string, isWatering: boolean, isPaused: boolean,
 *   nextWateringStart: number|null, lastContact: number|null}>}
 */
export async function fetchStatus(config, fetchImpl) {
  const json = await request(
    config,
    'GET',
    `controllers/${config.controller_id}`,
    undefined,
    fetchImpl,
  );
  const c = json?.controller;
  if (!c || typeof c !== 'object') {
    throw new HozelockError('Unexpected answer from the Hozelock cloud');
  }
  const next = c.nextWateringEvent;
  return {
    name: typeof c.name === 'string' && c.name !== '' ? c.name : 'Hozelock',
    isWatering: c.isWatering === true,
    isPaused: c.isPaused === true,
    nextWateringStart: next && next.enabled !== false && next.startTime ? next.startTime : null,
    lastContact: c.lastCommunicationWithServer ?? null,
  };
}

const action = (config, name, extra, fetchImpl) =>
  request(
    config,
    'POST',
    `controllers/actions/${name}`,
    { controllerIDs: [config.controller_id], ...extra },
    fetchImpl,
  );

export const waterNow = (config, minutes, fetchImpl) =>
  action(config, 'waterNow', { duration: Math.round(minutes * MINUTE_MS) }, fetchImpl);
export const stopWatering = (config, fetchImpl) => action(config, 'stopWatering', {}, fetchImpl);
export const pause = (config, days, fetchImpl) =>
  action(config, 'pause', { duration: Math.round(days) }, fetchImpl);
export const unpause = (config, fetchImpl) => action(config, 'unpause', {}, fetchImpl);
