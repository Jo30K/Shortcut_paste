/**
 * 内容脚本（单文件，勿使用 import，确保在所有页面可靠注入）
 */
(function () {
  const SNIPPETS_KEY = 'snippets';
  const SETTINGS_KEY = 'settings';
  const MODIFIER_KEYS = new Set(['Control', 'Alt', 'Shift', 'Meta']);

  /** @type {{ id: string, name: string, content: string, shortcut: string }[]} */
  let snippets = [];
  const DEFAULT_CLEAR_SHORTCUT = 'ctrl+alt+0';
  /** @type {{ clearShortcut: string }} */
  let settings = { clearShortcut: DEFAULT_CLEAR_SHORTCUT };
  let storageReady = false;
  /** @type {Element | null} */
  let lastEditable = null;

  function normalizeKey(key, code) {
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
   * @param {KeyboardEvent} e
   */
  function eventToShortcut(e) {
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
   * @param {string} shortcut
   */
  function findSnippet(shortcut) {
    if (!shortcut) return null;
    const n = shortcut.toLowerCase();
    return snippets.find((s) => s.shortcut && s.shortcut.toLowerCase() === n) || null;
  }

  function loadAll() {
    return new Promise((resolve) => {
      chrome.storage.local.get([SNIPPETS_KEY, SETTINGS_KEY], (data) => {
        const list = data[SNIPPETS_KEY];
        snippets = Array.isArray(list) ? list : [];
        const raw = data[SETTINGS_KEY];
        settings = {
          clearShortcut:
            raw && typeof raw.clearShortcut === 'string'
              ? raw.clearShortcut
              : DEFAULT_CLEAR_SHORTCUT,
        };
        resolve();
      });
    });
  }

  async function refresh() {
    await loadAll();
    storageReady = true;
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.snippets) {
      snippets = changes.snippets.newValue || [];
    }
    if (changes.settings) {
      const raw = changes.settings.newValue;
      settings = {
        clearShortcut:
          raw && typeof raw.clearShortcut === 'string'
            ? raw.clearShortcut
            : DEFAULT_CLEAR_SHORTCUT,
      };
    }
    storageReady = true;
  });

  refresh();

  /**
   * @param {Element} el
   */
  function isEditable(el) {
    if (el instanceof HTMLInputElement) {
      const type = (el.type || 'text').toLowerCase();
      const blocked = [
        'button',
        'submit',
        'reset',
        'checkbox',
        'radio',
        'file',
        'hidden',
        'image',
      ];
      return !blocked.includes(type) && !el.readOnly && !el.disabled;
    }
    if (el instanceof HTMLTextAreaElement) {
      return !el.readOnly && !el.disabled;
    }
    if (el.isContentEditable) return true;
    return el.getAttribute('contenteditable') === 'true';
  }

  /**
   * @param {FocusEvent} e
   */
  function findEditableFromEvent(e) {
    const path = e.composedPath ? e.composedPath() : [e.target];
    for (const node of path) {
      if (node instanceof Element && isEditable(node)) return node;
    }
    return null;
  }

  function getDeepActiveElement() {
    let el = document.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) {
      el = el.shadowRoot.activeElement;
    }
    return el;
  }

  function getTargetElement() {
    const active = getDeepActiveElement();
    if (active instanceof Element && isEditable(active)) return active;
    if (lastEditable && document.contains(lastEditable) && isEditable(lastEditable)) {
      return lastEditable;
    }
    return null;
  }

  document.addEventListener(
    'focusin',
    (e) => {
      const el = findEditableFromEvent(e);
      if (el) lastEditable = el;
    },
    true
  );

  /**
   * @param {HTMLInputElement | HTMLTextAreaElement} el
   * @param {string} value
   */
  function setNativeValue(el, value) {
    const proto =
      el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (descriptor?.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }
  }

  /**
   * @param {Element} el
   * @param {string} text
   */
  function insertInputElement(el, text) {
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
      return false;
    }

    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const newValue = el.value.slice(0, start) + text + el.value.slice(end);
    setNativeValue(el, newValue);

    const pos = start + text.length;
    try {
      el.setSelectionRange(pos, pos);
    } catch {
      /* 部分 input 类型不支持选区 */
    }

    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  /**
   * @param {Element} el
   * @param {string} text
   */
  function insertContentEditable(el, text) {
    el.focus();

    if (document.execCommand('insertText', false, text)) {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }

    const sel = el.ownerDocument.defaultView?.getSelection();
    if (!sel || sel.rangeCount === 0) {
      el.textContent = (el.textContent || '') + text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }

    const range = sel.getRangeAt(0);
    range.deleteContents();
    const node = document.createTextNode(text);
    range.insertNode(node);
    range.setStartAfter(node);
    range.setEndAfter(node);
    sel.removeAllRanges();
    sel.addRange(range);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  /**
   * @param {Element} el
   */
  function clearElement(el) {
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      setNativeValue(el, '');
      try {
        el.setSelectionRange(0, 0);
      } catch {
        /* ignore */
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') {
      el.focus();
      const doc = el.ownerDocument;
      const sel = doc.defaultView?.getSelection();
      if (sel) {
        const range = doc.createRange();
        range.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      if (doc.execCommand('delete', false, null)) {
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      }
      el.textContent = '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }

    return false;
  }

  function clearText() {
    const el = getTargetElement();
    if (!el) return false;
    return clearElement(el);
  }

  /**
   * @param {string} text
   */
  function insertText(text) {
    const el = getTargetElement();
    if (!el) return false;

    if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') {
      return insertContentEditable(el, text);
    }

    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      return insertInputElement(el, text);
    }

    return false;
  }

  /**
   * @param {string} message
   * @param {boolean} [isError]
   */
  function showToast(message, isError) {
    const id = 'quick-paste-toast';
    let toast = document.getElementById(id);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = id;
      Object.assign(toast.style, {
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: '2147483647',
        padding: '10px 16px',
        background: isError ? 'rgba(185, 28, 28, 0.95)' : 'rgba(30, 30, 30, 0.92)',
        color: '#fff',
        fontSize: '13px',
        fontFamily: 'system-ui, sans-serif',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
        pointerEvents: 'none',
        transition: 'opacity 0.2s',
      });
      (document.body || document.documentElement).appendChild(toast);
    }
    toast.style.background = isError
      ? 'rgba(185, 28, 28, 0.95)'
      : 'rgba(30, 30, 30, 0.92)';
    toast.textContent = message;
    toast.style.opacity = '1';
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.style.opacity = '0';
    }, 2000);
  }

  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.isComposing || !storageReady) return;

      const shortcut = eventToShortcut(e);
      if (!shortcut) return;

      const shortcutLower = shortcut.toLowerCase();

      if (
        settings.clearShortcut &&
        settings.clearShortcut.toLowerCase() === shortcutLower
      ) {
        const cleared = clearText();
        if (cleared) {
          e.preventDefault();
          e.stopImmediatePropagation();
          showToast('已清空输入框');
        } else {
          showToast('请先点击要清空的输入框', true);
        }
        return;
      }

      const snippet = findSnippet(shortcut);
      if (!snippet?.content) return;

      const inserted = insertText(snippet.content);
      if (inserted) {
        e.preventDefault();
        e.stopImmediatePropagation();
        showToast(`已粘贴：${snippet.name || '未命名'}`);
      } else {
        showToast('请先点击要填写的输入框', true);
      }
    },
    true
  );
})();
