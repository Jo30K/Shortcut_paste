import { formatShortcut } from '../shared/shortcuts.js';
import { loadSnippets } from '../shared/storage.js';

const listEl = document.getElementById('list');
const emptyEl = document.getElementById('empty');
const openOptions = document.getElementById('open-options');

openOptions.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

async function render() {
  const snippets = await loadSnippets();
  listEl.innerHTML = '';

  const usable = snippets.filter((s) => s.content);
  if (usable.length === 0) {
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');

  for (const s of usable) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.innerHTML = `
      <span class="name">${escapeHtml(s.name || '未命名')}</span>
      <span class="meta">${s.shortcut ? formatShortcut(s.shortcut) : '未设快捷键 · 需在页面输入框聚焦后使用'}</span>
    `;
    btn.title = '复制到剪贴板（也可在页面用快捷键粘贴）';
    btn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(s.content);
      btn.querySelector('.meta').textContent = '已复制到剪贴板';
      setTimeout(() => render(), 1200);
    });
    li.appendChild(btn);
    listEl.appendChild(li);
  }
}

/**
 * @param {string} s
 */
function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

render();
