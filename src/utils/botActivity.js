/**
 * Activity is independent from BotStatus so filters, counters and sorting keep their historical values.
 * ASF does not report which idle games Steam is actually running, so IDLE means "configured and allowed",
 * never "confirmed in execution".
 */
export const BotActivity = {
  FARMING: 'farming',
  IDLE: 'idle',
  PAUSED: 'paused',
  INACTIVE: 'inactive',
  BLOCKED: 'blocked',
  UNKNOWN: 'unknown',
};

export const BotConnection = {
  ATTENTION: 'attention',
  DISABLED: 'disabled',
  OFFLINE: 'offline',
  ONLINE: 'online',
  UNKNOWN: 'unknown',
};

/** Steam Network / ASF limit (ArchiHandler.MaxGamesPlayedConcurrently). */
export const MAX_IDLE_GAMES = 32;

export function normalizeIdleAppIds(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.reduce((ids, raw) => {
    const id = Number(raw);
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) return ids;
    seen.add(id);
    ids.push(id);
    return ids;
  }, []);
}

export function idleAppIdsOf(bot) {
  return normalizeIdleAppIds(bot && bot.config && bot.config.GamesPlayedWhileIdle);
}

export function customIdleNameOf(bot) {
  return String((bot && bot.config && bot.config.CustomGamePlayedWhileIdle) || '').trim();
}

export function getBotConnection(bot) {
  if (!bot) return BotConnection.UNKNOWN;
  if (bot.requiredInput) return BotConnection.ATTENTION;
  if (!bot.active) return BotConnection.DISABLED;
  if (!bot.isConnected) return BotConnection.OFFLINE;
  return BotConnection.ONLINE;
}

export function getBotActivity(bot) {
  if (!bot) return BotActivity.UNKNOWN;
  if (!bot.active || !bot.isConnected) return BotActivity.INACTIVE;
  if (bot.status === 'farming') return BotActivity.FARMING;
  if (bot.paused) return BotActivity.PAUSED;
  if (bot.isPlayingPossible === false) return BotActivity.BLOCKED;
  if (idleAppIdsOf(bot).length > 0) return BotActivity.IDLE;
  if (typeof bot.status === 'undefined') return BotActivity.UNKNOWN;
  return BotActivity.INACTIVE;
}

/** Idle covers are relevant when the bot is running, connected, allowed to play, and not currently farming cards. */
export function showsConfiguredIdle(bot) {
  if (!bot || !bot.active || !bot.isConnected || bot.isPlayingPossible === false) return false;
  if (bot.status === 'farming') return false;
  return idleAppIdsOf(bot).length > 0;
}
