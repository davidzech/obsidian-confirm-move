// Confirm Move: asks before drag-and-drop moves in the file explorer.
//
// Obsidian's rename/move events fire after the fact, so this intercepts the
// `drop` event in the capture phase, before the file explorer handles it.
// It reads the dragged item from `app.dragManager.draggable` (internal,
// undocumented API). If anything looks unfamiliar it gets out of the way and
// lets Obsidian handle the drop normally. Moves are done with
// `app.fileManager.renameFile`, which updates links like a normal move.

const { Plugin, Modal, Setting, TFolder, Notice } = require("obsidian");

class ConfirmModal extends Modal {
  constructor(app, title, lines, onResult) {
    super(app);
    this.title = title;
    this.lines = lines;
    this.onResult = onResult;
    this.result = false;
  }

  onOpen() {
    this.titleEl.setText(this.title);
    const list = this.contentEl.createEl("ul");
    for (const line of this.lines) list.createEl("li", { text: line });
    new Setting(this.contentEl)
      .addButton((b) => b.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((b) =>
        b
          .setButtonText("Move")
          .setCta()
          .onClick(() => {
            this.result = true;
            this.close();
          })
      );
  }

  onClose() {
    this.contentEl.empty();
    this.onResult(this.result);
  }
}

module.exports = class ConfirmMovePlugin extends Plugin {
  onload() {
    this.registerDomEvent(document, "drop", (evt) => this.onDrop(evt), {
      capture: true,
    });
  }

  onDrop(evt) {
    const target = evt.target instanceof Element ? evt.target : null;
    if (!target || !target.closest('.workspace-leaf-content[data-type="file-explorer"]')) return;

    const files = this.draggedFiles();
    if (!files) return; // External drop or unknown drag type: let Obsidian handle it.

    const destPath = this.destinationFolder(target);
    if (destPath === null) return;
    const dest = destPath === "/" ? this.app.vault.getRoot() : this.app.vault.getAbstractFileByPath(destPath);
    if (!(dest instanceof TFolder)) return;

    const moves = files
      .filter((f) => f.parent?.path !== dest.path) // Already there.
      .filter((f) => !(f instanceof TFolder && (dest.path === f.path || dest.path.startsWith(f.path + "/"))));

    // Block Obsidian's own handling from here on.
    evt.preventDefault();
    evt.stopImmediatePropagation();
    this.clearDropHighlight();
    if (moves.length === 0) return;

    const destLabel = dest.isRoot() ? "vault root" : dest.path;
    const title = moves.length === 1 ? `Move "${moves[0].name}"?` : `Move ${moves.length} items?`;
    const lines = moves.map((f) => `${f.path}  →  ${destLabel}/`);

    new ConfirmModal(this.app, title, lines, async (ok) => {
      if (!ok) return;
      for (const f of moves) {
        const newPath = dest.isRoot() ? f.name : `${dest.path}/${f.name}`;
        if (this.app.vault.getAbstractFileByPath(newPath)) {
          new Notice(`Confirm Move: "${newPath}" already exists; skipped.`);
          continue;
        }
        try {
          await this.app.fileManager.renameFile(f, newPath);
        } catch (e) {
          new Notice(`Confirm Move: failed to move "${f.path}": ${e.message ?? e}`);
        }
      }
    }).open();
  }

  // Returns the dragged vault items, or null if this isn't a vault file/folder drag.
  draggedFiles() {
    const d = this.app.dragManager?.draggable;
    if (!d) return null;
    if ((d.type === "file" || d.type === "folder") && d.file) return [d.file];
    if (d.type === "files" && Array.isArray(d.files) && d.files.length) return d.files;
    return null;
  }

  // Folder the item would land in: a folder row, a file row's parent, or root.
  destinationFolder(target) {
    const folderTitle = target.closest(".nav-folder-title[data-path]");
    if (folderTitle) return folderTitle.getAttribute("data-path");
    const fileTitle = target.closest(".nav-file-title[data-path]");
    if (fileTitle) {
      const file = this.app.vault.getAbstractFileByPath(fileTitle.getAttribute("data-path"));
      return file?.parent?.path ?? null;
    }
    const folderEl = target.closest(".nav-folder");
    const childTitle = folderEl?.querySelector(":scope > .nav-folder-title[data-path]");
    if (childTitle) return childTitle.getAttribute("data-path");
    return "/";
  }

  clearDropHighlight() {
    document.querySelectorAll(".is-being-dragged-over").forEach((el) => el.removeClass("is-being-dragged-over"));
  }
};
