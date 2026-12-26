import { STEAM_APP_ID, STEAM_COMMUNITY_CONTEXT_ID } from '../../bot-social/constants/steam-inventory';

/** ASF splits a single Steam offer at this many assets. */
export const STEAM_TRADE_OFFER_ASSET_LIMIT = 255;

/**
 * @param {unknown} value
 * @returns {string}
 */
export function asAssetId(value) {
  return String(value ?? '').trim();
}

/**
 * @param {{ appId?: unknown, contextId?: unknown }} [item]
 * @returns {{ appId: number, contextId: number }}
 */
export function inventoryContextOf(item = {}) {
  const appId = Number(item.appId);
  const contextId = Number(item.contextId);
  return {
    appId: Number.isFinite(appId) && appId > 0 ? appId : STEAM_APP_ID,
    contextId: Number.isFinite(contextId) && contextId > 0 ? contextId : STEAM_COMMUNITY_CONTEXT_ID,
  };
}

/**
 * @param {object} item
 * @returns {object}
 */
export function snapshotInventoryItem(item) {
  const context = inventoryContextOf(item);
  return {
    botName: String(item.botName || '').trim(),
    id: asAssetId(item.id || item.assetId),
    name: String(item.name || ''),
    amount: Math.max(1, Number(item.amount) || 1),
    iconUrl: String(item.iconUrl || ''),
    kind: String(item.kind || 'other'),
    type: String(item.type || ''),
    gameName: String(item.gameName || ''),
    gameAppId: String(item.gameAppId || ''),
    tradable: item.tradable !== false,
    appId: context.appId,
    contextId: context.contextId,
  };
}

/**
 * Split selected inventory items into transfer batches by source bot and inventory context.
 * Asset IDs stay strings and duplicates are dropped.
 * @param {object[]} items
 * @returns {{ sourceBotName: string, assetIds: string[], appId: number, contextId: number, items: object[] }[]}
 */
export function groupInventoryTransferBatches(items) {
  const map = new Map();
  (items || []).forEach(raw => {
    const item = snapshotInventoryItem(raw);
    if (!item.botName || !item.id) return;
    const key = `${item.botName}\u0000${item.appId}\u0000${item.contextId}`;
    if (!map.has(key)) {
      map.set(key, {
        sourceBotName: item.botName,
        assetIds: [],
        seen: new Set(),
        appId: item.appId,
        contextId: item.contextId,
        items: [],
      });
    }
    const batch = map.get(key);
    if (batch.seen.has(item.id)) return;
    batch.seen.add(item.id);
    batch.assetIds.push(item.id);
    batch.items.push(item);
  });

  return Array.from(map.values()).map(batch => ({
    sourceBotName: batch.sourceBotName,
    assetIds: batch.assetIds.slice(),
    appId: batch.appId,
    contextId: batch.contextId,
    items: batch.items.slice(),
  }));
}

/**
 * @param {{ assetIds?: string[] }[]} batches
 * @returns {number}
 */
export function estimateTransferLots(batches) {
  return (batches || []).reduce((sum, batch) => {
    const count = Array.isArray(batch.assetIds) ? batch.assetIds.length : 0;
    if (!count) return sum;
    return sum + Math.ceil(count / STEAM_TRADE_OFFER_ASSET_LIMIT);
  }, 0);
}

/**
 * @param {{
 *   items: object[],
 *   destinationBot: string,
 *   destinationSteamId?: string,
 *   bots?: object[],
 *   messageMode?: string,
 *   customMessage?: string,
 *   sendMessage?: string|null,
 *   effectiveMessage?: string,
 * }} input
 * @returns {{
 *   destinationBot: string,
 *   destinationSteamId: string,
 *   sourceBots: string[],
 *   items: object[],
 *   batches: object[],
 *   messageMode: string,
 *   customMessage: string,
 *   sendMessage: string|null,
 *   effectiveMessage: string,
 *   itemCount: number,
 *   unitCount: number,
 *   gameCount: number,
 *   estimatedLots: number,
 * }}
 */
export function freezeInventoryTransferSnapshot(input = {}) {
  const destinationBot = String(input.destinationBot || '').trim();
  const destinationSteamId = String(input.destinationSteamId || '').trim();
  const bots = Array.isArray(input.bots) ? input.bots : [];
  const steamByName = new Map(bots.map(bot => [String(bot.name || ''), String(bot.steamid || '')]));

  const items = (input.items || [])
    .map(snapshotInventoryItem)
    .filter(item => item.botName && item.id && item.tradable)
    .filter(item => item.botName !== destinationBot)
    .filter(item => {
      if (!destinationSteamId) return true;
      const sourceSteamId = steamByName.get(item.botName) || '';
      return !sourceSteamId || sourceSteamId !== destinationSteamId;
    });

  const batches = groupInventoryTransferBatches(items);
  const games = new Set(items.map(item => item.gameAppId || item.gameName).filter(Boolean));

  return {
    destinationBot,
    destinationSteamId,
    sourceBots: [...new Set(batches.map(batch => batch.sourceBotName))],
    items,
    batches,
    messageMode: input.messageMode === 'custom' ? 'custom' : 'default',
    customMessage: String(input.customMessage || ''),
    sendMessage: input.sendMessage || null,
    effectiveMessage: String(input.effectiveMessage || ''),
    itemCount: items.length,
    unitCount: items.reduce((sum, item) => sum + item.amount, 0),
    gameCount: games.size,
    estimatedLots: estimateTransferLots(batches),
  };
}

/**
 * Job params keep the confirmed snapshot, not live filters.
 * @param {ReturnType<typeof freezeInventoryTransferSnapshot>} snapshot
 * @returns {object}
 */
export function snapshotToJobParams(snapshot) {
  return {
    destinationBot: snapshot.destinationBot,
    destinationSteamId: snapshot.destinationSteamId,
    message: snapshot.sendMessage,
    messageMode: snapshot.messageMode,
    batches: (snapshot.batches || []).map(batch => ({
      sourceBotName: batch.sourceBotName,
      assetIds: (batch.assetIds || []).map(asAssetId).filter(Boolean),
      appId: batch.appId,
      contextId: batch.contextId,
    })),
  };
}
