import { get } from '../../../plugins/http';
import { DETECT_TTL_MS, PLUGIN_NAME } from './constants';

let cache = { at: 0, loaded: null, version: null };
let inFlight = null;

export function invalidatePluginDetect() {
  cache = { at: 0, loaded: null, version: null };
}

function isNamedPlugin(plugin) {
  const name = String(plugin?.Name || '').toLowerCase();
  return name === PLUGIN_NAME.toLowerCase();
}

function normalizePluginVersion(raw) {
  if (!raw) return null;
  return String(raw).trim().replace(/^(\d+\.\d+\.\d+)\.0$/, '$1');
}

export async function getBotSocialPluginInfo({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache.loaded != null && now - cache.at < DETECT_TTL_MS) {
    return { loaded: cache.loaded, version: cache.version };
  }

  if (!force && inFlight) return inFlight;

  inFlight = get('Plugins', { official: false, custom: true })
    .then(custom => {
      const list = Array.isArray(custom) ? custom : [];
      const match = list.find(isNamedPlugin);
      const loaded = Boolean(match);
      const version = loaded ? normalizePluginVersion(match.Version) : null;
      cache = { at: Date.now(), loaded, version };
      return { loaded, version };
    })
    .catch(err => {
      cache = { at: Date.now(), loaded: null, version: null };
      throw err;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

export async function isBotSocialPluginLoaded({ force = false } = {}) {
  const info = await getBotSocialPluginInfo({ force });
  return info.loaded;
}
