# 快捷粘贴（浏览器扩展）

在任意网页的输入框、文本域或可编辑区域中，用**自定义快捷键**一键插入预设文本。

## 功能

- 多条预设：名称、内容、快捷键均可自定义
- **一键清空**：可自定义快捷键，清空当前聚焦的输入框
- 快捷键录制：在设置页点击快捷键框后按下组合键即可
- 自动插入：光标在输入框内时按下快捷键，直接插入（非剪贴板粘贴）
- **备份 / 恢复**：导出 JSON 备份；支持导入并替换或合并
- 弹窗快捷：点击扩展图标可复制到剪贴板

## 安装（Chrome / Edge）

1. 打开 `chrome://extensions` 或 `edge://extensions`
2. 开启「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本项目文件夹 `Quick Tools`

首次安装会自动打开设置页。

## 使用

1. 在设置页配置 **一键清空** 快捷键（默认 `Ctrl+Alt+0`）和预设条目
2. 填写**内容**并设置**快捷键**（建议 `Ctrl+Alt+数字`，减少与浏览器冲突）
3. 点击 **保存**
4. 打开目标网页，用鼠标点进要填写的输入框
5. 按下对应快捷键插入内容，或按清空快捷键清除输入框

### 备份

- **导出备份**：下载包含所有条目和设置的 JSON 文件
- **导入并替换**：用备份完全覆盖当前配置
- **导入并合并**：保留现有条目，同 id 的更新、新的追加

## 说明

- 修改设置后务必点击 **保存**，并在 `chrome://extensions` 点击扩展的 **重新加载**，然后 **刷新目标网页**
- 必须先让输入框获得焦点（光标在里面）；若未聚焦会提示「请先点击要填写的输入框」
- 部分网站使用特殊编辑器，若无法插入可改用弹窗「复制」后手动粘贴
- 快捷键仅在普通网页生效；在 `chrome://` 等浏览器内部页面无法使用

## 故障排查

| 现象 | 处理 |
|------|------|
| 完全无反应 | 扩展 → 重新加载；刷新网页；确认已在设置页保存 |
| 提示「请先点击输入框」 | 用鼠标点一下输入框后再按快捷键 |
| 有提示但字没进去 | 可能是 React 等复杂页面，先用弹窗「复制」再 Ctrl+V |

## 项目结构

```
manifest.json          # 扩展配置
content/content.js     # 监听快捷键并插入文本
options/               # 设置页（管理条目）
popup/                 # 扩展图标弹窗
shared/                # 共用逻辑
```


------------------------------------------------------------------------------------------------------------------------------------------



# Quick Paste (Browser Extension)
In the input box, text field, or editable area of any webpage, use **custom shortcut keys** to insert preset text with one keystroke.
## Function
- Multiple presets: Customizable name, content, and shortcut keys
- **One-click Clear**: Customizable shortcut key to clear the currently focused input box
- Shortcut key recording: Click the shortcut key box on the settings page and press the key combination
- Automatic insertion: When the cursor is within the input box, pressing the shortcut key will directly insert the content (without using the clipboard for pasting)
- **Backup / Restore**: Export JSON backups; supports importing and either replacing or merging
- Pop-up shortcut: Click the extension icon to copy to the clipboard
## Installation (Chrome / Edge)
1. Open `chrome://extensions` or `edge://extensions`
2. Enable "Developer Mode"
3. Click on "Load Unzipped Extension"
4. Select the project folder `Quick Tools`
The settings page will automatically open upon first installation.
## Usage
1. Configure the **One-click Clear** shortcut key (default: `Ctrl+Alt+0`) and preset entries on the settings page
2. Fill in **contents** and set **shortcut keys** (it is recommended to use `Ctrl+Alt+Number` to reduce conflicts with the browser)
3. Click **Save**
4. Open the target webpage and click into the input box with the mouse to fill in
5. Press the corresponding shortcut key to insert content, or press the clear shortcut key to clear the input box
### Backup
- **Export Backup**: Download a JSON file containing all entries and settings
- **Import and Replace**: Completely overwrite the current configuration with the backup
- **Import and Merge**: Keep existing entries, update with the same id, and append new entries
## Description
- After modifying the settings, be sure to click **Save**, and then click **Reload** for the extension in `chrome://extensions`. After that, **refresh the target webpage**
- The input box must first gain focus (with the cursor inside); if it is not focused, a prompt will appear saying "Please click the input box to be filled in first"
- Some websites use special editors. If you cannot insert content, you can use the pop-up "copy" and paste it manually
- The shortcut keys only work on regular web pages; they are not functional on browser internal pages such as `chrome://`
## Troubleshooting
| Phenomenon | Treatment |
|------|------|
| No response at all | Expand → Reload; Refresh the page; Confirm that it has been saved on the settings page |
| Prompt: "Please click the input box first" | Click the input box with the mouse and then press the shortcut key |
| Prompt is displayed but the text is not entered | This may be due to complex pages like React. First, use the pop-up to "copy", then press Ctrl+V |
## Project Structure
```
manifest.json          # Extension configuration
content/content.js     # Listen to shortcut keys and insert text
options/               # Settings page (admin entry)
popup/                 # Extension icon pop-up
shared/                # Shared logic
```
