import {
  createEmptySnippet,
  eventToShortcut,
  formatShortcut,
} from '../shared/shortcuts.js';
import { DEFAULT_SETTINGS } from '../shared/settings.js';
import {
  buildBackup,
  findDuplicateShortcut,
  importBackup,
  loadSettings,
  loadSnippets,
  saveSettings,
  saveSnippets,
} from '../shared/storage.js';

const listEl = document.getElementById('snippet-list');
const template = document.getElementById('snippet-template');
const btnAdd = document.getElementById('btn-add');
const btnSave = document.getElementById('btn-save');
const statusEl = document.getElementById('status');
const clearShortcutBtn = document.getElementById('clear-shortcut-btn');
const btnExport = document.getElementById('btn-export');
const btnImportReplace = document.getElementById('btn-import-replace');
const btnImportMerge = document.getElementById('btn-import-merge');
const importFile = document.getElementById('import-file');

/** @type {import('../shared/shortcuts.js').Snippet[]} */
let snippets = [];

/** @type {import('../shared/settings.js').Settings} */
let settings = { ...DEFAULT_SETTINGS };

/** @type {string | null} */
let recordingId = null;

/** @type {'snippet' | 'clear' | null} */
let recordingTarget = null;

async function init() {
  [snippets, settings] = await Promise.all([loadSnippets(), loadSettings()]);

  if (snippets.length === 0) {
    snippets = [
      {
        ...createEmptySnippet(),
        name: '示例',
        content: 'hello@example.com',
        shortcut: 'ctrl+alt+1',
      },
    ];
  }

  updateClearShortcutButton();
  render();
}

function render() {
  listEl.innerHTML = '';
  if (snippets.length === 0) {
    listEl.innerHTML = '<p class="empty-hint">暂无条目，点击下方添加</p>';
    return;
  }

  for (const snippet of snippets) {
    listEl.appendChild(createCard(snippet));
  }
}

/**
 * @param {import('../shared/shortcuts.js').Snippet} snippet
 */
function createCard(snippet) {
  const node = template.content.firstElementChild.cloneNode(true);
  node.dataset.id = snippet.id;

  const nameInput = node.querySelector('.name');
  const contentInput = node.querySelector('.content');
  const shortcutBtn = node.querySelector('.shortcut-btn');
  const deleteBtn = node.querySelector('.btn-delete');

  nameInput.value = snippet.name;
  contentInput.value = snippet.content;
  updateShortcutButton(shortcutBtn, snippet.shortcut);

  nameInput.addEventListener('input', () => {
    snippet.name = nameInput.value;
  });

  contentInput.addEventListener('input', () => {
    snippet.content = contentInput.value;
  });

  shortcutBtn.addEventListener('click', () => {
    startRecording('snippet', snippet.id, shortcutBtn);
  });

  deleteBtn.addEventListener('click', () => {
    snippets = snippets.filter((s) => s.id !== snippet.id);
    if (recordingId === snippet.id) stopRecording();
    render();
  });

  return node;
}

function updateClearShortcutButton() {
  updateShortcutButton(
    clearShortcutBtn,
    settings.clearShortcut,
    settings.clearShortcut ? undefined : '点击后按下组合键…'
  );
}

/**
 * @param {HTMLButtonElement} btn
 * @param {string} shortcut
 * @param {string} [placeholder]
 */
function updateShortcutButton(btn, shortcut, placeholder) {
  btn.textContent = shortcut ? formatShortcut(shortcut) : placeholder || '点击后按下组合键…';
  btn.dataset.recording = 'false';
  btn.classList.remove('conflict');
}

/**
 * @param {'snippet' | 'clear'} target
 * @param {string} [id]
 * @param {HTMLButtonElement} btn
 */
function startRecording(target, id, btn) {
  stopRecording();

  recordingTarget = target;
  recordingId = id || null;
  btn.dataset.recording = 'true';
  btn.textContent = '请按下快捷键…（Esc 取消）';

  const onKeyDown = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.key === 'Escape') {
      stopRecording();
      if (target === 'clear') {
        updateClearShortcutButton();
      } else {
        const s = snippets.find((x) => x.id === id);
        updateShortcutButton(btn, s?.shortcut || '');
      }
      return;
    }

    const shortcut = eventToShortcut(e);
    if (!shortcut) return;

    if (target === 'clear') {
      settings.clearShortcut = shortcut;
      updateClearShortcutButton();
    } else {
      const snippet = snippets.find((s) => s.id === id);
      if (snippet) {
        snippet.shortcut = shortcut;
        updateShortcutButton(btn, shortcut);
      }
    }

    highlightConflicts();
    stopRecording();
  };

  const cleanup = () => {
    window.removeEventListener('keydown', onKeyDown, true);
  };

  stopRecording._cleanup = cleanup;
  window.addEventListener('keydown', onKeyDown, true);
}

function stopRecording() {
  if (stopRecording._cleanup) {
    stopRecording._cleanup();
    stopRecording._cleanup = null;
  }
  recordingTarget = null;
  recordingId = null;
}

function highlightConflicts() {
  const dup = findDuplicateShortcut(snippets, settings);

  document.querySelectorAll('.snippet-card .shortcut-btn').forEach((btn) => {
    btn.classList.remove('conflict');
  });
  clearShortcutBtn.classList.remove('conflict');

  if (!dup) return;

  if (settings.clearShortcut?.toLowerCase() === dup.shortcut) {
    clearShortcutBtn.classList.add('conflict');
  }

  document.querySelectorAll('.snippet-card').forEach((card) => {
    const id = card.dataset.id;
    const snippet = snippets.find((s) => s.id === id);
    const btn = card.querySelector('.shortcut-btn');
    if (snippet?.shortcut?.toLowerCase() === dup.shortcut) {
      btn.classList.add('conflict');
    }
  });
}

function collectFromDom() {
  document.querySelectorAll('.snippet-card').forEach((card) => {
    const id = card.dataset.id;
    const snippet = snippets.find((s) => s.id === id);
    if (!snippet) return;
    snippet.name = card.querySelector('.name').value.trim();
    snippet.content = card.querySelector('.content').value;
  });
}

function validate() {
  const dup = findDuplicateShortcut(snippets, settings);
  if (dup) {
    setStatus(`快捷键冲突：${formatShortcut(dup.shortcut)}（${dup.a} 与 ${dup.b}）`, 'err');
    return false;
  }
  const missing = snippets.filter((s) => s.content && !s.shortcut);
  if (missing.length) {
    setStatus('有内容但未设置快捷键的条目', 'err');
    return false;
  }
  return true;
}

/**
 * @param {string} msg
 * @param {'ok' | 'err' | ''} type
 */
function setStatus(msg, type = '') {
  statusEl.textContent = msg;
  statusEl.className = 'status' + (type ? ` ${type}` : '');
}

async function persist() {
  collectFromDom();
  snippets = snippets.filter((s) => s.name || s.content || s.shortcut);
  if (!validate()) {
    highlightConflicts();
    return false;
  }
  await Promise.all([saveSnippets(snippets), saveSettings(settings)]);
  return true;
}

btnAdd.addEventListener('click', () => {
  snippets.push(createEmptySnippet());
  render();
});

clearShortcutBtn.addEventListener('click', () => {
  startRecording('clear', null, clearShortcutBtn);
});

btnSave.addEventListener('click', async () => {
  if (await persist()) {
    setStatus('已保存', 'ok');
    render();
  }
});

btnExport.addEventListener('click', async () => {
  if (!(await persist())) return;

  const backup = await buildBackup();
  const date = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `快捷粘贴备份_${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
  setStatus('备份已导出', 'ok');
});

/** @type {'replace' | 'merge' | null} */
let pendingImportMode = null;

btnImportReplace.addEventListener('click', () => {
  pendingImportMode = 'replace';
  importFile.click();
});

btnImportMerge.addEventListener('click', () => {
  pendingImportMode = 'merge';
  importFile.click();
});

importFile.addEventListener('change', async () => {
  const file = importFile.files?.[0];
  importFile.value = '';
  const mode = pendingImportMode;
  pendingImportMode = null;
  if (!file || !mode) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    if (mode === 'replace' && snippets.length > 0) {
      const ok = confirm('导入将替换当前所有条目和设置，是否继续？');
      if (!ok) return;
    }

    await importBackup(data, { merge: mode === 'merge' });
    [snippets, settings] = await Promise.all([loadSnippets(), loadSettings()]);
    updateClearShortcutButton();
    render();
    highlightConflicts();
    setStatus(mode === 'merge' ? '已合并导入' : '已替换导入', 'ok');
  } catch (err) {
    setStatus(err instanceof Error ? err.message : '导入失败', 'err');
  }
});

init();
