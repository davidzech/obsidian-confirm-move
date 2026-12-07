# Confirm Move

An Obsidian plugin that asks for confirmation before a drag-and-drop move in the file explorer.

Accidentally dragging a note or folder into the wrong place is easy, and Obsidian moves it immediately. With Confirm Move, dropping shows a dialog listing what will move and where. **Move** performs it; **Cancel** (or Esc) leaves everything where it was.

## Behavior

- Applies to drags *within* the file explorer: single files, folders, and multi-selections.
- Moves go through `app.fileManager.renameFile`, so internal links update exactly as with a normal move.
- Drops that are no-ops (same folder, or a folder into itself) are ignored.
- If a file with the same name already exists at the destination, that item is skipped with a notice.
- Drops from outside Obsidian (e.g. Finder) and drags into editors or canvases are untouched.

## Caveat

Obsidian has no public API for cancelling a move, so the plugin intercepts the `drop` event and reads the dragged item from `app.dragManager`, which is internal. If a future Obsidian release changes that, the plugin falls back to doing nothing and Obsidian's normal (unconfirmed) drop behavior applies.

## Install

**With BRAT:** install [BRAT](https://github.com/TfTHacker/obsidian42-brat), run *BRAT: Add a beta plugin*, and enter `davidzech/obsidian-confirm-move`.

**Manually:** copy `main.js` and `manifest.json` from the latest release into `<vault>/.obsidian/plugins/confirm-move/`, then enable *Confirm Move* in Settings → Community plugins.

## Releasing

Bump `version` in `manifest.json` (and add it to `versions.json`), commit, then push a tag with the same version, no `v` prefix:

```sh
git tag 1.0.1 && git push origin 1.0.1
```

The release workflow attaches `main.js` and `manifest.json`.

## License

MIT
