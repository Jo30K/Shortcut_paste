/** @typedef {import('./shortcuts.js').Snippet} Snippet */
/** @typedef {import('./settings.js').Settings} Settings */

import { normalizeSettings } from './settings.js';

const SNIPPETS_KEY = 'snippets';
const SETTINGS_KEY = 'settings';
export const BACKUP_VERSION = 1;
export const BACKUP_APP = 'quick-paste';

/**
 * @returns {Promise<Snippet[]>}
 */
export async function loadSnippets() {
  const data = await chrome.storage.local.get(SNIPPETS_KEY);
  const list = data[SNIPPETS_KEY];
  return Array.isArray(list) ? list : [];
}

/**
 * @param {Snippet[]} snippets
 */
export async function saveSnippets(snippets) {
  await chrome.storage.local.set({ [SNIPPETS_KEY]: snippets });
}

/**
 * @returns {Promise<Settings>}
 */
export async function loadSettings() {
  const data = await chrome.storage.local.get(SETTINGS_KEY);
  return normalizeSettings(data[SETTINGS_KEY]);
}

/**
 * @param {Settings} settings
 */
export async function saveSettings(settings) {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

/**
 * @returns {Promise<{ version: number, exportedAt: string, app: string, snippets: Snippet[], settings: Settings }>}
 */
export async function buildBackup() {
  const [snippets, settings] = await Promise.all([loadSnippets(), loadSettings()]);
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    app: BACKUP_APP,
    snippets,
    settings,
  };
}

/**
 * @param {unknown} data
 * @returns {{ snippets: Snippet[], settings: Settings }}
 */
export function parseBackup(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('无效的备份文件');
  }

  const obj = /** @type {Record<string, unknown>} */ (data);

  if (obj.app && obj.app !== BACKUP_APP) {
    throw new Error('备份文件不是本扩展导出的');
  }

  if (!Array.isArray(obj.snippets)) {
    throw new Error('备份缺少条目数据');
  }

  const snippets = obj.snippets.map((item, index) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`第 ${index + 1} 条条目格式错误`);
    }
    const s = /** @type {Record<string, unknown>} */ (item);
    if (typeof s.id !== 'string' || !s.id) {
      throw new Error(`第 ${index + 1} 条缺少 id`);
    }
    return {
      id: s.id,
      name: typeof s.name === 'string' ? s.name : '',
      content: typeof s.content === 'string' ? s.content : '',
      shortcut: typeof s.shortcut === 'string' ? s.shortcut : '',
    };
  });

  return {
    snippets,
    settings: normalizeSettings(obj.settings),
  };
}

/**
 * @param {unknown} data
 * @param {{ merge?: boolean }} [opts]
 */
export async function importBackup(data, opts = {}) {
  const { snippets: imported, settings: importedSettings } = parseBackup(data);

  if (opts.merge) {
    const existing = await loadSnippets();
    const map = new Map(existing.map((s) => [s.id, s]));
    for (const s of imported) {
      map.set(s.id, s);
    }
    await saveSnippets([...map.values()]);
    const current = await loadSettings();
    await saveSettings({ ...current, ...importedSettings });
  } else {
    await saveSnippets(imported);
    await saveSettings(importedSettings);
  }
}

/**
 * @param {Snippet[]} snippets
 * @param {Settings} settings
 */
export function findDuplicateShortcut(snippets, settings) {
  const seen = new Map();
  const check = (shortcut, label) => {
    if (!shortcut) return null;
    const key = shortcut.toLowerCase();
    if (seen.has(key)) {
      return { shortcut: key, a: seen.get(key), b: label };
    }
    seen.set(key, label);
    return null;
  };

  if (settings.clearShortcut) {
    const dup = check(settings.clearShortcut, '一键清空');
    if (dup) return dup;
  }

  for (const s of snippets) {
    if (!s.shortcut) continue;
    const dup = check(s.shortcut, s.name || '未命名');
    if (dup) return dup;
  }

  return null;
}
