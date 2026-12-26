import { peek } from '../features/bot-social/cache/query-cache';
import { loadGameStats } from '../features/bot-social/cache/bot-social-queries';
import { isBotSocialPluginLoaded } from '../features/bot-social/plugin-gate/detect';

const namesByAppId = new Map();
const inflightByBot = new Map();

export function rememberGameName(appId, name) {
  const id = Number(appId);
  const label = String(name || '').trim();
  if (!Number.isInteger(id) || id <= 0 || !label) return;
  namesByAppId.set(id, label);
}

export function peekGameName(appId) {
  return namesByAppId.get(Number(appId)) || '';
}

function namesFromGames(games, appIds) {
  const wanted = new Set((appIds || []).map(Number));
  (games || []).forEach(game => {
    const id = Number(game && game.appId);
    if (!wanted.has(id) || !game.name) return;
    rememberGameName(id, game.name);
  });
}

export function namesFromBotCache(botName, appIds) {
  if (!botName) return;
  ['games', 'gameStats'].forEach(resource => {
    const cached = peek(resource, botName);
    const games = (cached && cached.data && cached.data.games) || [];
    namesFromGames(games, appIds);
  });
}

export function collectKnownNames(appIds) {
  const names = {};
  (appIds || []).forEach(appId => {
    const name = peekGameName(appId);
    if (name) names[appId] = name;
  });
  return names;
}

/**
 * Resolve display names for the requested AppIDs.
 * Never downloads a full Steam library just to label a few games.
 * Without ASFBotSocial, names stay optional and AppIDs remain visible.
 */
export async function resolveGameNames({ botName, appIds } = {}) {
  const ids = [...new Set((appIds || []).map(Number).filter(id => Number.isInteger(id) && id > 0))];
  namesFromBotCache(botName, ids);

  const missing = ids.filter(id => !peekGameName(id));
  if (!missing.length || !botName) return collectKnownNames(ids);

  try {
    const loaded = await isBotSocialPluginLoaded();
    if (!loaded) return collectKnownNames(ids);

    let pending = inflightByBot.get(botName);
    if (!pending) {
      pending = loadGameStats(botName).finally(() => {
        if (inflightByBot.get(botName) === pending) inflightByBot.delete(botName);
      });
      inflightByBot.set(botName, pending);
    }

    const result = await pending;
    const games = (result && result.data && result.data.games) || [];
    namesFromGames(games, ids);
  } catch {
    // Names are optional.
  }

  return collectKnownNames(ids);
}
