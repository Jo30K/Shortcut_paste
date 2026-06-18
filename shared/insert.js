/**
 * 向当前焦点元素插入文本
 * @param {string} text
 * @returns {boolean} 是否成功插入
 */
function getDeepActiveElement() {
  let el = document.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement) {
    el = el.shadowRoot.activeElement;
  }
  return el;
}

export function insertIntoFocusedElement(text) {
  const active = getDeepActiveElement();
  const el = active instanceof Element && isEditable(active) ? active : null;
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
 * @param {Element} el
 */
function isEditable(el) {
  if (el instanceof HTMLInputElement) {
    const type = (el.type || 'text').toLowerCase();
    const blocked = ['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'hidden', 'image'];
    return !blocked.includes(type) && !el.readOnly && !el.disabled;
  }
  if (el instanceof HTMLTextAreaElement) {
    return !el.readOnly && !el.disabled;
  }
  if (el.isContentEditable) return true;
  return el.getAttribute('contenteditable') === 'true';
}

/**
 * @param {HTMLInputElement | HTMLTextAreaElement} el
 * @param {string} text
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

function insertInputElement(el, text) {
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
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) {
    el.textContent = (el.textContent || '') + text;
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
