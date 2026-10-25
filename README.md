# Local Command and Start Center

A private start page for your browser. It replaces the New Tab page with a Google search bar, shortcut tiles, a local password vault, and a custom wallpaper. Everything is stored on your own computer. Nothing is sent anywhere.

A Chrome extension (Manifest V3). See the [Changelog](#changelog) for the latest version.

## Features
- **Google search** box, focused as soon as you open a tab
- **Shortcut tiles** for your sites and local devices (routers, NAS, dashboards)
- **Vault**: import a password-manager CSV, search it, and copy a username or password with one click
- **Custom wallpaper** with adjustable position
- **Full backup and restore** in a single JSON file
- Works in Chrome, Edge, and Brave (any Chromium browser that supports Manifest V3)

## Install
1. Download this repository (green **Code** button → **Download ZIP**, or `git clone`) and unzip it.
2. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder that directly contains `manifest.json`.
5. Open a new tab.

To also use it as your startup page: Settings → On startup → *Open the New Tab page*.

> Chrome extensions can't change a browser's "Home" button page. Use the New Tab / startup setting above.

## Keyboard shortcuts
| Action | Keys |
|---|---|
| New shortcut | `Alt` + `N` |
| Edit shortcut (while hovering it) | `Alt` + `E` |
| Delete shortcut (while hovering it) | `Alt` + `D` |
| Change wallpaper | `Alt` + `B` |
| Nudge wallpaper | `Alt` + `Arrow keys` |
| Reset wallpaper | `Alt` + `F1` |
| Purge vault | `Alt` + `F2` |
| Help panel | `?` |

Click a shortcut to open it in the current tab. Ctrl/Cmd-click or middle-click opens a new tab. To always open a new tab, set `OPEN_IN_NEW_TAB = true` at the top of `newtab.js`.

## Backup and restore (do this before removing or reinstalling)
1. Click **DOWNLOAD BACKUP**. This saves `LC_Master_v1.0.0.json` with your shortcuts, wallpaper, and vault. It is the only file you need to keep.
2. Remove, reinstall, or update the extension.
3. Open a new tab and click **RESTORE DATA**, then pick the JSON file. A summary shows what was found before anything is replaced.

Other options:
- **EXPORT VAULT CSV** saves only your vault as a CSV (`name,username,password`).
- **IMPORT CSV VAULT** replaces the vault from a CSV. It looks for name/title/site/url, user/login/email, and password columns, so Chrome and most password-manager exports work.
- Both file pickers accept either format and detect which one you gave them.

**Removing the extension erases its stored data.** Always download a backup first.

## Versioning
The version lives in exactly one place: `"version"` in `manifest.json`. The page reads it from there. Backups, restores, and exports never change it. Change it by hand when you release a change.

## Privacy
- All data (shortcuts, wallpaper, vault) is stored locally with `chrome.storage.local`.
- The extension makes no network requests of its own. The search box submits to Google only when you press Enter, and shortcuts only open the addresses you saved.
- Requested permissions: `storage` and `unlimitedStorage` (so large wallpapers fit). Nothing else.
- **Vault passwords are stored unencrypted** in browser storage. Anyone with access to your browser profile could read them. Treat this as a convenience, and keep important credentials in a dedicated password manager.

## License
Released under the [MIT License](LICENSE). You're free to use, copy, modify, and share it.

## Project layout
```
manifest.json   extension definition and the single source of the version number
LICENSE         MIT license
newtab.html     page structure
newtab.css      styling
newtab.js       all behavior
icons/          16, 48, and 128 px icons
```

The `"key"` line in `manifest.json` pins the extension ID so your data is found again if you move or reload the folder. Don't delete it for personal use.

## Changelog
### 1.0.0
First release as a Chrome extension (converted from the standalone `Search.html` page, last at 1.3.x).
- Fixed: version number no longer changes when you download a backup
- Fixed: shortcut and vault text is no longer inserted as HTML
- Fixed: CSV import handles quotes, commas, empty fields, and Windows line endings
- Fixed: Alt shortcuts work on macOS; typing `?` in a box no longer opens help
- Fixed: shortcut URLs are validated and get `https://` added when missing
- Fixed: large wallpapers no longer hit the browser storage limit
- Added: reads backups from older versions and reports what it restored
- Added: vault CSV export, smart import for JSON or CSV
