/**
 * ASF MachineName uses String.Format with {0} host, {1} public identifier and {2} version.
 * Empty token values keep the original placeholder so the preview stays faithful when IPC
 * does not expose the host name or PublicIdentifier. BuildVariant is an architecture label,
 * not the public identifier.
 */

export function isValidMachineNameFormat(value) {
  const raw = String(value || '');
  if (!raw) return true;

  const withoutEscapes = raw.replace(/\{\{/g, '').replace(/\}\}/g, '');
  if (/[{}]/.test(withoutEscapes.replace(/\{[012]\}/g, ''))) return false;
  return true;
}

export function previewMachineName(format, tokens = {}) {
  const raw = String(format || '').trim();
  if (!raw) return '';

  const host = tokens.host || '{0}';
  const identifier = tokens.identifier || '{1}';
  const version = tokens.version || '{2}';

  return raw
    .replace(/\{\{/g, '\uE000')
    .replace(/\}\}/g, '\uE001')
    .replace(/\{0\}/g, host)
    .replace(/\{1\}/g, identifier)
    .replace(/\{2\}/g, version)
    .replace(/\uE000/g, '{')
    .replace(/\uE001/g, '}');
}
