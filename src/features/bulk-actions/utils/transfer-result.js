/**
 * Interpret ASFBotSocial Inventory/Transfer responses.
 * The plugin contract is Ok / Requested / Transferred / Skipped / Message.
 * Unknown payloads are never treated as success.
 */

/**
 * @param {object|null|undefined} entry
 * @param {string} pascal
 * @param {string} camel
 * @returns {any}
 */
export function pickField(entry, pascal, camel) {
  if (!entry || typeof entry !== 'object') return undefined;
  if (Object.prototype.hasOwnProperty.call(entry, pascal)) return entry[pascal];
  if (Object.prototype.hasOwnProperty.call(entry, camel)) return entry[camel];
  return undefined;
}

/**
 * @param {any} payload
 * @param {string} sourceBotName
 * @returns {object|null}
 */
export function unwrapTransferEntry(payload, sourceBotName) {
  if (!payload || typeof payload !== 'object') return null;
  if (sourceBotName && payload[sourceBotName] && typeof payload[sourceBotName] === 'object') {
    return payload[sourceBotName];
  }
  const matchKey = Object.keys(payload).find(
    key => key.toLowerCase() === String(sourceBotName || '').toLowerCase(),
  );
  if (matchKey && payload[matchKey] && typeof payload[matchKey] === 'object') {
    return payload[matchKey];
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'Ok')
    || Object.prototype.hasOwnProperty.call(payload, 'ok')) {
    return payload;
  }
  return payload;
}

/**
 * @param {any} skipped
 * @returns {number}
 */
export function skippedCountOf(skipped) {
  if (Array.isArray(skipped)) return skipped.length;
  const n = Number(skipped);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * @param {any} payload
 * @param {string} sourceBotName
 * @param {{ requestedFallback?: number }} [opts]
 * @returns {{
 *   botName: string,
 *   ok: boolean,
 *   partial: boolean,
 *   unconfirmed: boolean,
 *   rateLimited: boolean,
 *   offerSent: boolean,
 *   pendingAcceptance: boolean,
 *   requested: number,
 *   transferred: number,
 *   skippedCount: number,
 *   message: string,
 *   outcome: 'ok'|'partial'|'fail'|'unconfirmed'|'rate-limited',
 * }}
 */
export function interpretTransferResponse(payload, sourceBotName, opts = {}) {
  const botName = String(sourceBotName || '');
  const entry = unwrapTransferEntry(payload, sourceBotName);
  const requestedFallback = Math.max(0, Number(opts.requestedFallback) || 0);

  if (!entry || typeof entry !== 'object') {
    return failRow(botName, 'unconfirmed', {
      unconfirmed: true,
      requested: requestedFallback,
      message: '',
    });
  }

  const okFlag = pickField(entry, 'Ok', 'ok');
  if (typeof okFlag !== 'boolean') {
    return failRow(botName, 'unconfirmed', {
      unconfirmed: true,
      requested: requestedFallback,
      message: String(pickField(entry, 'Message', 'message') || ''),
    });
  }

  const requested = Number(pickField(entry, 'Requested', 'requested'));
  const transferred = Number(pickField(entry, 'Transferred', 'transferred'));
  const skippedCount = skippedCountOf(pickField(entry, 'Skipped', 'skipped'));
  const pluginMessage = String(pickField(entry, 'Message', 'message') || '');
  const requestedSafe = Number.isFinite(requested) ? requested : requestedFallback;
  let transferredSafe = 0;
  if (Number.isFinite(transferred)) transferredSafe = transferred;
  else if (okFlag) transferredSafe = requestedSafe;
  const partial = okFlag && (skippedCount > 0 || (requestedSafe > 0 && transferredSafe < requestedSafe));

  if (!okFlag) {
    return {
      botName,
      ok: false,
      partial: false,
      unconfirmed: false,
      rateLimited: false,
      offerSent: false,
      pendingAcceptance: false,
      requested: requestedSafe,
      transferred: transferredSafe,
      skippedCount,
      message: pluginMessage,
      outcome: 'fail',
    };
  }

  return {
    botName,
    ok: true,
    partial,
    unconfirmed: false,
    rateLimited: false,
    offerSent: true,
    pendingAcceptance: true,
    requested: requestedSafe,
    transferred: transferredSafe,
    skippedCount,
    message: pluginMessage,
    outcome: partial ? 'partial' : 'ok',
  };
}

/**
 * @param {any} err
 * @param {string} sourceBotName
 * @returns {ReturnType<typeof interpretTransferResponse>}
 */
export function interpretTransferError(err, sourceBotName) {
  const status = err?.result?.status ?? err?.response?.status ?? err?.status;
  const code = err?.code;
  const rateLimited = status === 429 || code === 'RATE_LIMITED' || code === 'ERR_RATE_LIMITED';
  const message = String(err?.message || err || '');
  if (rateLimited) {
    return failRow(String(sourceBotName || ''), 'rate-limited', {
      rateLimited: true,
      message,
    });
  }
  const timedOut = code === 'ECONNABORTED' || /timeout/i.test(message);
  return failRow(String(sourceBotName || ''), timedOut ? 'unconfirmed' : 'fail', {
    unconfirmed: timedOut || !message,
    message,
  });
}

function failRow(botName, outcome, extra = {}) {
  return {
    botName,
    ok: false,
    partial: false,
    unconfirmed: Boolean(extra.unconfirmed),
    rateLimited: Boolean(extra.rateLimited),
    offerSent: false,
    pendingAcceptance: false,
    requested: extra.requested || 0,
    transferred: 0,
    skippedCount: extra.skippedCount || 0,
    message: extra.message || '',
    outcome,
  };
}
