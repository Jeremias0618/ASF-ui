/**
 * Steam trade-offer messages are composed by ASF:
 *   Sent by {PublicIdentifier}/{version} ({custom})
 * The full string is limited to 128 UTF-16 code units. IPC currently exposes
 * Version and BuildVariant, but not PublicIdentifier. BuildVariant is an
 * architecture label (win-x64), not the product identifier.
 */

export const MAX_TRADE_MESSAGE_LENGTH = 128;
export const TRADE_MESSAGE_WRAPPER_LENGTH = 3; // space + opening parenthesis + closing parenthesis
export const CONSERVATIVE_PUBLIC_IDENTIFIER_LENGTH = 32;
export const FALLBACK_ASF_VERSION = '0.0.0.0';

/**
 * @param {unknown} value
 * @returns {number}
 */
export function utf16Length(value) {
  return String(value ?? '').length;
}

/**
 * @param {unknown} value
 * @returns {string}
 */
export function trimTradeMessage(value) {
  return String(value ?? '').trim();
}

/**
 * @param {{ publicIdentifier?: string|null, version?: string|null }} [meta]
 * @returns {{ identifier: string, version: string, approximate: boolean }}
 */
export function resolveTradeIdentity(meta = {}) {
  const identifier = String(meta.publicIdentifier || '').trim();
  const version = String(meta.version || '').trim() || FALLBACK_ASF_VERSION;
  if (identifier) {
    return { identifier, version, approximate: false };
  }
  return {
    identifier: 'x'.repeat(CONSERVATIVE_PUBLIC_IDENTIFIER_LENGTH),
    version,
    approximate: true,
  };
}

/**
 * @param {{ publicIdentifier?: string|null, version?: string|null, displayIdentifier?: string }} [meta]
 * @returns {string}
 */
export function asfTradePrefix(meta = {}) {
  const identity = resolveTradeIdentity(meta);
  const identifier = identity.approximate
    ? String(meta.displayIdentifier || '{ASF}')
    : identity.identifier;
  return `Sent by ${identifier}/${identity.version}`;
}

/**
 * Conservative prefix used only for the length budget.
 * @param {{ publicIdentifier?: string|null, version?: string|null }} [meta]
 * @returns {string}
 */
export function asfTradePrefixForLimit(meta = {}) {
  const identity = resolveTradeIdentity(meta);
  return `Sent by ${identity.identifier}/${identity.version}`;
}

/**
 * @param {{ publicIdentifier?: string|null, version?: string|null }} [meta]
 * @returns {number}
 */
export function maxCustomTradeMessageLength(meta = {}) {
  const prefix = asfTradePrefixForLimit(meta);
  return Math.max(0, MAX_TRADE_MESSAGE_LENGTH - utf16Length(prefix) - TRADE_MESSAGE_WRAPPER_LENGTH);
}

/**
 * Plugin default when Message is omitted or blank.
 * @param {string} targetBotName
 * @returns {string}
 */
export function defaultPluginTradeMessage(targetBotName) {
  return `ASFBotSocial → ${String(targetBotName || '').trim()}`;
}

/**
 * @param {{ mode?: string, customMessage?: string, targetBotName?: string }} input
 * @returns {{ mode: 'default'|'custom', customMessage: string, effectiveMessage: string, sendMessage: string|null }}
 */
export function resolveEffectiveTradeMessage(input = {}) {
  const mode = input.mode === 'custom' ? 'custom' : 'default';
  const customMessage = trimTradeMessage(input.customMessage);
  if (mode === 'custom') {
    return {
      mode,
      customMessage,
      effectiveMessage: customMessage,
      sendMessage: customMessage || null,
    };
  }
  return {
    mode: 'default',
    customMessage,
    effectiveMessage: defaultPluginTradeMessage(input.targetBotName),
    sendMessage: null,
  };
}

/**
 * @param {string} body
 * @param {{ publicIdentifier?: string|null, version?: string|null, displayIdentifier?: string }} [meta]
 * @returns {string}
 */
export function buildSteamTradePreview(body, meta = {}) {
  return `${asfTradePrefix(meta)} (${String(body || '')})`;
}

/**
 * @param {{ mode?: string, customMessage?: string, targetBotName?: string, publicIdentifier?: string|null, version?: string|null }} input
 * @returns {{
 *   ok: boolean,
 *   reason: '' | 'empty' | 'too-long',
 *   mode: 'default'|'custom',
 *   customMessage: string,
 *   effectiveMessage: string,
 *   sendMessage: string|null,
 *   customLength: number,
 *   maxCustomLength: number,
 *   preview: string,
 *   approximate: boolean,
 * }}
 */
export function validateTradeMessage(input = {}) {
  const resolved = resolveEffectiveTradeMessage(input);
  const identity = resolveTradeIdentity(input);
  const maxCustomLength = maxCustomTradeMessageLength(input);
  const customLength = utf16Length(resolved.mode === 'custom' ? resolved.customMessage : resolved.effectiveMessage);
  let reason = '';
  if (resolved.mode === 'custom' && !resolved.customMessage) reason = 'empty';
  else if (resolved.mode === 'custom' && customLength > maxCustomLength) reason = 'too-long';
  else if (
    resolved.mode === 'custom'
    && utf16Length(`${asfTradePrefixForLimit(input)} (${resolved.customMessage})`) > MAX_TRADE_MESSAGE_LENGTH
  ) {
    reason = 'too-long';
  }

  return {
    ok: !reason,
    reason,
    mode: resolved.mode,
    customMessage: resolved.customMessage,
    effectiveMessage: resolved.effectiveMessage,
    sendMessage: resolved.sendMessage,
    customLength: resolved.mode === 'custom' ? utf16Length(resolved.customMessage) : utf16Length(resolved.effectiveMessage),
    maxCustomLength,
    preview: buildSteamTradePreview(resolved.effectiveMessage, {
      ...input,
      displayIdentifier: input.displayIdentifier,
    }),
    approximate: identity.approximate,
  };
}
