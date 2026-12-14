// Shared test helpers: a fake Hozelock cloud, no network.
import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig({ hub_id: 'A1B2C3' });

/**
 * Replace globalThis.fetch with a fake cloud. `state` is mutable: tests flip
 * `isWatering` between polls. Every call is recorded in `calls`.
 */
export function mockCloud(t, state = {}) {
  const calls = [];
  const cloud = {
    calls,
    state: { isWatering: false, isPaused: false, name: 'Garden', fail: false, ...state },
  };
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : undefined });
    if (cloud.state.fail) return new Response('nope', { status: 500 });
    if (init.method === 'GET') {
      const { name, isWatering, isPaused } = cloud.state;
      return Response.json({
        controller: {
          name,
          isWatering,
          isPaused,
          lastCommunicationWithServer: 1,
          nextWateringEvent: { startTime: 1_800_000_000_000, enabled: true },
        },
      });
    }
    return Response.json({ errorCode: 0 });
  });
  return cloud;
}
