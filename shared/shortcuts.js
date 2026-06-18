/** @typedef {{ id: string, name: string, content: string, shortcut: string }} Snippet */

const MODIFIER_KEYS = new Set(['Control', 'Alt', 'Shift', 'Meta']);

/**
 * @param {KeyboardEvent} e
 * @returns {string | null}
 */
export function eventToShortcut(e) {
  const key = normalizeKey(e.key, e.code);
  if (!key || MODIFIER_KEYS.has(e.key)) return null;

  const parts = [];
  if (e.ctrlKey) parts.push('ctrl');
  if (e.altKey) parts.push('alt');
  if (e.shiftKey) parts.push('shift');
  if (e.metaKey) parts.push('meta');
  parts.push(key);
  return parts.join('+');
}

/**
 * @param {string} key
 * @param {string} [code]
 */
export function normalizeKey(key, code) {
  if (code && /^Digit(\d)$/.test(code)) return code.slice(5);
  if (code && /^Numpad(\d)$/.test(code)) return code.slice(6);
  if (!key) return '';
  if (key === ' ') return 'space';
  if (key.length === 1) return key.toLowerCase();
  const map = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    Escape: 'esc',
    Delete: 'del',
    Backspace: 'backspace',
    Enter: 'enter',
    Tab: 'tab',
  };
  return map[key] || key.toLowerCase();
}

/**
 * @param {string} shortcut
 */
export function formatShortcut(shortcut) {
  if (!shortcut) return '未设置';
  return shortcut
    .split('+')
    .map((p) => {
      const labels = {
        ctrl: 'Ctrl',
        alt: 'Alt',
        shift: 'Shift',
        meta: 'Win',
        space: 'Space',
        esc: 'Esc',
        del: 'Del',
        enter: 'Enter',
        tab: 'Tab',
      };
      return labels[p] || p.toUpperCase();
    })
    .join(' + ');
}

/**
 * @param {Snippet[]} snippets
 * @param {string} shortcut
 */
export function findSnippetByShortcut(snippets, shortcut) {
  if (!shortcut) return null;
  const normalized = shortcut.toLowerCase();
  return snippets.find((s) => s.shortcut && s.shortcut.toLowerCase() === normalized) || null;
}

/**
 * @returns {Snippet}
 */
export function createEmptySnippet() {
  return {
    id: crypto.randomUUID(),
    name: '',
    content: '',
    shortcut: '',
  };
}
