/** @typedef {{ clearShortcut: string }} Settings */

export const DEFAULT_SETTINGS = /** @type {Settings} */ ({
  clearShortcut: 'ctrl+alt+0',
});

/**
 * @param {unknown} raw
 * @returns {Settings}
 */
export function normalizeSettings(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const obj = /** @type {Record<string, unknown>} */ (raw);
  return {
    clearShortcut:
      typeof obj.clearShortcut === 'string' ? obj.clearShortcut : DEFAULT_SETTINGS.clearShortcut,
  };
}
