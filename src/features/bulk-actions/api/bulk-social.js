import { post } from '../../../plugins/http';
import { transferInventory } from '../../bot-social/api/bot-social';
import { parseGameAppId } from '../../bot-social/utils/game-target';
import { interpretTransferError, interpretTransferResponse } from '../utils/transfer-result';

/**
 * @param {string|string[]} botNames
 * @returns {string}
 */
export function toBotNamesParam(botNames) {
  const list = Array.isArray(botNames) ? botNames : [botNames];
  return list
    .map(name => String(name || '').trim())
    .filter(Boolean)
    .join(',');
}

function socialBase(botNames) {
  return `BotSocial/${encodeURIComponent(toBotNamesParam(botNames))}`;
}

/**
 * Flatten MutationsResponse dictionary into per-bot rows.
 * @param {Record<string, any>} payload
 * @returns {{ botName: string, ok: boolean, message: string, target?: string }[]}
 */
export function flattenMutationResults(payload) {
  if (!payload || typeof payload !== 'object') return [];
  const rows = [];
  Object.keys(payload).forEach(botName => {
    const entry = payload[botName];
    const results = entry?.Results ?? entry?.results;
    if (Array.isArray(results) && results.length) {
      results.forEach(item => {
        rows.push({
          botName,
          ok: (item?.Success ?? item?.success) === true,
          message: String(item?.Message ?? item?.message ?? ''),
          target: String(item?.Target ?? item?.target ?? ''),
        });
      });
      return;
    }
    const ok = (entry?.Success ?? entry?.success);
    if (typeof ok === 'boolean') {
      rows.push({
        botName,
        ok,
        message: String(entry?.Message ?? entry?.message ?? ''),
      });
      return;
    }
    rows.push({
      botName,
      ok: true,
      message: '',
    });
  });
  return rows;
}

/**
 * Flatten DiscoveryQueue/Explore dictionary into per-bot rows.
 * @param {Record<string, any>} payload
 * @returns {{ botName: string, ok: boolean, message: string }[]}
 */
export function flattenDiscoveryExploreResults(payload) {
  if (!payload || typeof payload !== 'object') return [];
  return Object.keys(payload).map(botName => {
    const entry = payload[botName];
    const ok = (entry?.Success ?? entry?.success) === true;
    const message = String(entry?.Message ?? entry?.message ?? '');
    const apps = entry?.AppsCleared ?? entry?.appsCleared;
    const queuesDone = entry?.QueuesCompleted ?? entry?.queuesCompleted;
    const detail = [
      message,
      apps != null ? `apps=${apps}` : '',
      queuesDone != null ? `queues=${queuesDone}` : '',
    ].filter(Boolean).join(' · ');
    return {
      botName,
      ok,
      message: detail || message,
    };
  });
}

export function friendsAdd(botNames, targets) {
  return post(`${socialBase(botNames)}/Friends/Add`, { Targets: targets });
}

export function groupsJoin(botNames, targets) {
  return post(`${socialBase(botNames)}/Groups/Join`, { Targets: targets });
}

export function followersFollow(botNames, targets) {
  return post(`${socialBase(botNames)}/Followers/Follow`, { Targets: targets });
}

export function curatorsFollow(botNames, targets) {
  return post(`${socialBase(botNames)}/Curators/Follow`, { Targets: targets });
}

export function reviewsVote(botNames, { url, vote }) {
  return post(`${socialBase(botNames)}/Reviews/Vote`, { Url: url, Vote: vote });
}

export function sharedFilesAct(botNames, { url, vote, favorite }) {
  return post(`${socialBase(botNames)}/SharedFiles/Act`, {
    Url: url,
    Vote: vote || null,
    Favorite: !!favorite,
  });
}

export function wishlistFollowAdd(botNames, url) {
  return post(`${socialBase(botNames)}/Wishlist/FollowAndAdd`, { Url: url });
}

export function wishlistAdd(botNames, appIds) {
  return post(`${socialBase(botNames)}/Wishlist/Add`, { AppIds: appIds });
}

export function gamesAdd(botNames, appIds) {
  return post(`${socialBase(botNames)}/Games/Add`, { AppIds: appIds });
}

/** Clear Steam discovery queue(s) for one or many bots (Queues 1–3). */
export function exploreDiscoveryQueues(botNames, queues = 1) {
  return post(`${socialBase(botNames)}/DiscoveryQueue/Explore`, { Queues: queues });
}

/**
 * Resolve AppIDs from a URL / numeric paste for Games.Add / Wishlist.Add.
 * @param {string} raw
 * @returns {number[]}
 */
export function resolveAppIdsFromInput(raw) {
  const appId = parseGameAppId(raw);
  return appId ? [appId] : [];
}

/**
 * Run inventory transfers grouped by source bot (API allows one source per call).
 * @param {{ sourceBotName: string, assetIds: string[], appId?: number, contextId?: number }[]} batches
 * @param {string} targetBotName
 * @param {{ message?: string|null, onBatch?: (info: { index: number, total: number, sourceBotName: string }) => void, shouldCancel?: () => boolean }} [hooks]
 */
export async function transferInventoryBatches(batches, targetBotName, hooks = {}) {
  const results = [];
  const total = batches.length;
  for (let index = 0; index < batches.length; index += 1) {
    if (hooks.shouldCancel?.()) break;
    const batch = batches[index];
    hooks.onBatch?.({ index: index + 1, total, sourceBotName: batch.sourceBotName });
    try {
      const payload = await transferInventory(batch.sourceBotName, {
        assetIds: (batch.assetIds || []).map(id => String(id)),
        targetBotName,
        appId: batch.appId,
        contextId: batch.contextId,
        message: hooks.message || undefined,
      });
      const interpreted = interpretTransferResponse(payload, batch.sourceBotName, {
        requestedFallback: (batch.assetIds || []).length,
      });
      results.push({
        ...interpreted,
        itemCount: (batch.assetIds || []).length,
      });
    } catch (err) {
      results.push({
        ...interpretTransferError(err, batch.sourceBotName),
        itemCount: (batch.assetIds || []).length,
      });
    }
  }
  return results;
}

/**
 * @param {string} api
 * @param {string[]} botNames
 * @param {{ target: string, vote?: string, favorite?: boolean }} opts
 */
export async function runUrlBotsApi(api, botNames, opts) {
  const target = String(opts.target || '').trim();
  switch (api) {
    case 'friendsAdd':
      return friendsAdd(botNames, [target]);
    case 'groupsJoin':
      return groupsJoin(botNames, [target]);
    case 'followersFollow':
      return followersFollow(botNames, [target]);
    case 'curatorsFollow':
      return curatorsFollow(botNames, [target]);
    case 'wishlistFollowAdd':
      return wishlistFollowAdd(botNames, target);
    case 'wishlistAdd': {
      const appIds = resolveAppIdsFromInput(target);
      if (!appIds.length) throw new Error('INVALID_APP_ID');
      return wishlistAdd(botNames, appIds);
    }
    case 'gamesAdd': {
      const appIds = resolveAppIdsFromInput(target);
      if (!appIds.length) throw new Error('INVALID_APP_ID');
      return gamesAdd(botNames, appIds);
    }
    default:
      throw new Error(`Unknown bulk api: ${api}`);
  }
}
