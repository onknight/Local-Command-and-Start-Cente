# Changelog

## 1.5.0
- **Added:** new logo and icons: a glowing magnifier with a `>_` command prompt in the lens
- **Added:** shortcut sorting: A-Z, Z-A and Most Used (SORT button above the tiles, or Alt + S)
- **Added:** each shortcut counts its clicks for Most Used. Editing a shortcut keeps its count.
- **Added:** backups now include click counts and the sort choice. Older backups still restore, with counts starting at zero.

## 1.4.0
- **Added:** voice search: mic button in the search box, Alt + V to start or stop, Esc to cancel
- **Added:** one-time microphone setup page for when Chrome won't show its permission pop-up on the New Tab page
- **Added:** Search section in the help panel

## 1.3.8
- **Changed:** restore reads backups leniently and reports what it found
- **Added:** vault CSV export
- **Added:** smart import: both file pickers accept JSON or CSV
- **Changed:** extension ID pinned with `"key"` in `manifest.json`

## Earlier
- Converted from the standalone `Search.html` page to a Chrome Manifest V3 new-tab extension.
