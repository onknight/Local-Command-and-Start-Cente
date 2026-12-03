<div align="center">

<img src="Local-Command-logo.svg" alt="Local Command and Start Center logo" width="160">
<p align="center">
  <img src="https://github.com/onknight/Local-Command-and-Start-Cente/blob/main/sample.jpg?raw=true" alt="Local Command and Start Center Dashboard Preview" width="850">
</p>
# Local Command and Start Center

**A private start page for your browser.** It replaces the New Tab page with Google search (now with voice), sortable shortcut tiles, a local password vault and your own wallpaper. Everything is stored on your computer.

![Version](https://img.shields.io/badge/version-1.5.0-6a5acd)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

<img src="docs/screenshot.png" alt="Local Command and Start Center screenshot" width="900">

</div>

---

## Features

- 🔎 **Google search box**, focused as soon as you open a tab
- 🎤 **Voice search**: click the mic or press **Alt + V**, speak, and it searches when you stop talking
- 🧭 **Shortcut tiles** for websites and local devices (routers, NAS, Home Assistant, dashboards)
- 🔤 **Sorting**: **A-Z**, **Z-A** or **Most Used**, which ranks tiles by how often you click them
- 🔐 **Vault**: import a password-manager CSV, search it, and copy a username or password in one click
- 🖼️ **Custom wallpaper** you can nudge into position
- 💾 **Full backup and restore** in a single JSON file
- ⌨️ **Keyboard-first "stealth" UI**: management controls stay hidden behind shortcuts
- 🌐 Works in **Chrome** and **Edge** (any Chromium browser with Manifest V3; voice search doesn't work in Brave)

## Install

This extension isn't on the Chrome Web Store. You load it yourself:

1. Download the latest zip from [**Releases**](../../releases), or use **Code → Download ZIP**, and unzip it.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the folder that directly contains `manifest.json`.
5. Open a new tab.

To also use it as your startup page: **Settings → On startup → Open the New Tab page**.

> Chrome extensions can't change the browser's Home button page. Use the New Tab or startup setting above.

### Updating

1. Click **DOWNLOAD BACKUP** first, just in case.
2. Replace the files in your extension folder with the new ones.
3. In `chrome://extensions`, click the **reload arrow** on the extension's card. It should show the new version.

Your shortcuts, vault and wallpaper stay put. The `"key"` in `manifest.json` pins the extension's ID, so Chrome finds your data again. Don't delete that line.

## Keyboard shortcuts

| Action | Keys |
| --- | --- |
| Voice search (start / stop) | <kbd>Alt</kbd> + <kbd>V</kbd> |
| Cancel voice search | <kbd>Esc</kbd> |
| Change sort (A-Z → Z-A → Most Used) | <kbd>Alt</kbd> + <kbd>S</kbd> |
| New shortcut | <kbd>Alt</kbd> + <kbd>N</kbd> |
| Edit shortcut (while hovering it) | <kbd>Alt</kbd> + <kbd>E</kbd> |
| Delete shortcut (while hovering it) | <kbd>Alt</kbd> + <kbd>D</kbd> |
| Change wallpaper | <kbd>Alt</kbd> + <kbd>B</kbd> |
| Nudge wallpaper | <kbd>Alt</kbd> + <kbd>Arrow keys</kbd> |
| Reset wallpaper | <kbd>Alt</kbd> + <kbd>F1</kbd> |
| Purge vault | <kbd>Alt</kbd> + <kbd>F2</kbd> |
| Help panel | <kbd>?</kbd> |
| Close panels | <kbd>Esc</kbd> |

Click a shortcut to open it in the current tab. Ctrl/Cmd-click or middle-click opens a new tab. To always open a new tab, set `OPEN_IN_NEW_TAB = true` at the top of `newtab.js`.

## Voice search

Click the 🎤 in the search box (or press **Alt + V**) and speak. Your words appear as you talk, and it searches Google when you stop. Click the mic again to stop early, or press **Esc** to cancel.

- **First use:** Chrome asks for microphone permission once. If the pop-up doesn't appear on the New Tab page, the extension opens a small setup tab. Click **ALLOW MICROPHONE** there.
- **Options** at the top of the voice section in `newtab.js`:
  - `VOICE_AUTO_SEARCH = false` fills the box without searching, so you can check it before pressing Enter.
  - `VOICE_LANGUAGE = "en-CA"` (or `"fr-CA"`, etc.) sets the language. Leave it blank to use the browser's language.

## Sorting

The **SORT** button above the tiles (or **Alt + S**) switches between:

- **A-Z / Z-A**: by name. Capital letters don't matter, and numbers sort naturally (Server 9 comes before Server 10).
- **Most Used**: the tiles you click most come first, with ties sorted A-Z. New clicks reorder the tiles the next time you open a tab, so nothing jumps under your mouse.

Your choice is remembered. Sorting only changes how tiles are shown, not your saved list.

## Backup and restore

| Button | What it does |
| --- | --- |
| **DOWNLOAD BACKUP** | Saves `LC_Master_v###.json`: shortcuts, click counts, sort choice, wallpaper and vault. This is the only file you need to keep. |
| **RESTORE DATA** | Loads a backup. It shows what it found before anything is replaced. It also reads backups from older versions. |
| **EXPORT VAULT CSV** | Saves only the vault as a CSV (`name,username,password`). |
| **IMPORT CSV VAULT** | Replaces the vault from a CSV. It finds name/title/site/url, user/login/email and password columns, so Chrome and most password-manager exports work. |

Both file pickers accept either format and detect which one you gave them.

> ⚠️ **Removing the extension erases its stored data.** Always download a backup first.

## Privacy

- All data (shortcuts, wallpaper, vault, settings) is stored locally with `chrome.storage.local`.
- The extension makes no network requests of its own. The search box goes to Google only when you search, and shortcuts open only the addresses you saved.
- **Voice search** uses the browser's built-in speech recognition. In Chrome, what you say is sent to Google's speech service to be turned into text, like the mic on google.com. This happens only while the mic is on.
- Permissions requested: `storage` and `unlimitedStorage` (so large wallpapers fit). Nothing else.
- ⚠️ **Vault passwords are stored unencrypted** in browser storage. Anyone with access to your browser profile could read them. Treat the vault as a convenience, and keep important credentials in a dedicated password manager.

## Project layout

```
manifest.json     Extension definition; the single source of the version number
newtab.html       Page structure
newtab.css        Styling
newtab.js         All behaviour (search, voice, shortcuts, sorting, vault, backup)
mic-setup.html    One-time microphone permission page
mic-setup.js      Script for the microphone page
icons/            16, 48 and 128 px icons
docs/             Logo (SVG + 512 px), banner and screenshot for this README
```

## Versioning

The version is set in one place only: `"version"` in `manifest.json`. The page reads it from there. Backups, restores and exports never change it. See [CHANGELOG.md](CHANGELOG.md) for what changed in each version.

## License

Released under the [MIT License](LICENSE). You're free to use, copy, modify and share it.
