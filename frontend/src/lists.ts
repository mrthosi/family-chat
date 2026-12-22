import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { Translate } from "./i18n";
import type { ListInfo, TodoItem } from "./types";
import { listIcon, matchItems, normalizeItem } from "./util";

const BACK = "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z";
const SEND = "M2,21L23,12L2,3V10L17,12L2,14V21Z";
const LONG_PRESS_MS = 450;
/** A row dragged sideways this far (part of its width) is deleted. */
const SWIPE_DELETE = 0.35;
const UNDO_MS = 6000;

export type ListAction =
  | { action: "add"; text: string }
  | { action: "toggle"; uid: string; done: boolean }
  | { action: "remove"; items: TodoItem[] }
  | { action: "rename"; uid: string; text: string }
  | { action: "clear_completed" }
  | { action: "back" };

interface Swipe {
  uid: string;
  startX: number;
  startY: number;
  dx: number;
  active: boolean;
  width: number;
}

/**
 * A shared list (a Home Assistant to-do list) shown like a chat: open items
 * with a tick box, completed ones folded away at the bottom, and a composer
 * that adds items. The panel does the server calls; this only shows and asks.
 */
export class FamilyChatList extends LitElement {
  static properties = {
    info: { attribute: false },
    items: { attribute: false },
    fresh: { attribute: false },
    t: { attribute: false },
    narrow: { type: Boolean },
    _draft: { state: true },
    _showDone: { state: true },
    _menu: { state: true },
    _renaming: { state: true },
    _swipe: { state: true },
    _undo: { state: true },
    _flash: { state: true },
  };

  info!: ListInfo;
  items: TodoItem[] | undefined;
  /** Items that were new to the user when the list was opened. */
  fresh: Set<string> | null = null;
  t!: Translate;
  private _flash: string | null = null;
  narrow = false;
  private _draft = "";
  private _showDone = false;
  private _menu: TodoItem | null = null;
  private _renaming: { uid: string; text: string } | null = null;
  private _swipe: Swipe | null = null;
  private _undo: TodoItem[] | null = null;
  private _undoTimer?: number;
  private _pressTimer?: number;
  private _suppressClick = false;

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.clearTimeout(this._undoTimer);
    window.clearTimeout(this._pressTimer);
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("info") && changed.get("info")?.entity_id !== this.info?.entity_id) {
      this._draft = "";
      this._menu = null;
      this._renaming = null;
      this._showDone = false;
      this._undo = null;
    }
  }

  private _emit(detail: ListAction): void {
    this.dispatchEvent(new CustomEvent<ListAction>("list-action", { detail, bubbles: true, composed: true }));
  }

  // -- adding ---------------------------------------------------------------

  private _add(): void {
    const text = this._draft.trim();
    if (!text) return;
    this._draft = "";
    this._emit({ action: "add", text });
    this.renderRoot.querySelector<HTMLInputElement>(".composer input")?.focus();
  }

  /** Existing items like the one being typed, so it can be put back instead. */
  private _suggestions(): TodoItem[] {
    const typed = normalizeItem(this._draft);
    const matches = matchItems(this.items ?? [], this._draft, 8);
    // Ones that can be put back first; an exact open match stays visible too.
    const done = matches.filter((i) => i.status === "completed");
    const open = matches.filter((i) => i.status !== "completed");
    const exact = (i: TodoItem) => (normalizeItem(i.summary) === typed ? 0 : 1);
    return [...done.sort((a, b) => exact(a) - exact(b)), ...open.sort((a, b) => exact(a) - exact(b))].slice(0, 6);
  }

  private _pickSuggestion(item: TodoItem): void {
    this._draft = "";
    if (item.status === "completed") {
      if (this.info.can_update) this._emit({ action: "toggle", uid: item.uid, done: false });
      else this._emit({ action: "add", text: item.summary });
      return;
    }
    // Already on the list: show where.
    this._flash = item.uid;
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector(`[data-uid="${CSS.escape(item.uid)}"]`)?.scrollIntoView({ block: "nearest" }),
    );
    window.setTimeout(() => {
      if (this._flash === item.uid) this._flash = null;
    }, 1500);
  }

  private _renderSuggestions(): TemplateResult | typeof nothing {
    const suggestions = this._suggestions();
    if (!suggestions.length) return nothing;
    return html`<div class="suggestions">
      ${suggestions.map((item) => {
        const done = item.status === "completed";
        return html`<button
          type="button"
          class="chip ${done ? "restore" : "exists"}"
          title=${done ? this.t("list_suggest_restore") : this.t("list_suggest_exists")}
          @pointerdown=${(ev: Event) => ev.preventDefault()}
          @click=${() => this._pickSuggestion(item)}
        >
          <span class="chip-icon">${done ? "↺" : "✓"}</span>
          <span class="chip-text">${item.summary}</span>
          <span class="chip-note">${done ? this.t("list_suggest_restore") : this.t("list_suggest_exists")}</span>
        </button>`;
      })}
    </div>`;
  }

  // -- items ----------------------------------------------------------------

  private _toggle(item: TodoItem): void {
    if (this._suppressClick) {
      this._suppressClick = false;
      return;
    }
    if (!this.info.can_update || this._renaming?.uid === item.uid) return;
    navigator.vibrate?.(8);
    this._emit({ action: "toggle", uid: item.uid, done: item.status !== "completed" });
  }

  private _remove(items: TodoItem[]): void {
    this._menu = null;
    if (!items.length) return;
    this._emit({ action: "remove", items });
    this._undo = items;
    window.clearTimeout(this._undoTimer);
    this._undoTimer = window.setTimeout(() => (this._undo = null), UNDO_MS);
  }

  private _restoreRemoved(): void {
    const items = this._undo;
    this._undo = null;
    window.clearTimeout(this._undoTimer);
    if (items?.length) this._emit({ action: "add", text: items.map((i) => i.summary).join("\n") });
  }

  private _startRename(item: TodoItem): void {
    this._menu = null;
    this._renaming = { uid: item.uid, text: item.summary };
    void this.updateComplete.then(() => {
      const input = this.renderRoot.querySelector<HTMLInputElement>(".rename");
      input?.focus();
      input?.select();
    });
  }

  private _saveRename(): void {
    const renaming = this._renaming;
    this._renaming = null;
    if (!renaming) return;
    const old = this.items?.find((i) => i.uid === renaming.uid);
    const text = renaming.text.trim();
    if (text && old && text !== old.summary) this._emit({ action: "rename", uid: renaming.uid, text });
  }

  // -- long press and swipe ---------------------------------------------------

  private _pointerDown(item: TodoItem, ev: PointerEvent): void {
    if (ev.button > 0 || this._renaming) return;
    window.clearTimeout(this._pressTimer);
    if (this.info.can_update || this.info.can_delete) {
      this._pressTimer = window.setTimeout(() => {
        this._suppressClick = true;
        this._swipe = null;
        this._menu = item;
        navigator.vibrate?.(10);
      }, LONG_PRESS_MS);
    }
    if (this.info.can_delete) {
      const row = ev.currentTarget as HTMLElement;
      this._swipe = { uid: item.uid, startX: ev.clientX, startY: ev.clientY, dx: 0, active: false, width: row.offsetWidth };
    }
  }

  private _pointerMove(ev: PointerEvent): void {
    const swipe = this._swipe;
    if (!swipe) return;
    const dx = ev.clientX - swipe.startX;
    const dy = ev.clientY - swipe.startY;
    if (!swipe.active) {
      if (Math.abs(dy) > 12) {
        // Scrolling the list, not swiping.
        this._swipe = null;
        window.clearTimeout(this._pressTimer);
        return;
      }
      if (Math.abs(dx) < 12) return;
      window.clearTimeout(this._pressTimer);
      (ev.currentTarget as HTMLElement).setPointerCapture?.(ev.pointerId);
    }
    this._swipe = { ...swipe, dx, active: true };
  }

  private _pointerUp(item: TodoItem): void {
    window.clearTimeout(this._pressTimer);
    const swipe = this._swipe;
    this._swipe = null;
    if (!swipe?.active) return;
    // A drag is not a tap.
    this._suppressClick = true;
    window.setTimeout(() => (this._suppressClick = false), 0);
    if (Math.abs(swipe.dx) > swipe.width * SWIPE_DELETE) this._remove([item]);
  }

  private _pointerCancel(): void {
    window.clearTimeout(this._pressTimer);
    this._swipe = null;
  }

  // -- rendering ----------------------------------------------------------------

  private _renderItem(item: TodoItem): TemplateResult {
    const done = item.status === "completed";
    const swipe = this._swipe?.uid === item.uid && this._swipe.active ? this._swipe : null;
    const renaming = this._renaming?.uid === item.uid ? this._renaming : null;
    const style = swipe
      ? `transform:translateX(${swipe.dx}px);opacity:${Math.max(0.3, 1 - Math.abs(swipe.dx) / swipe.width)}`
      : "";
    const fresh = !done && !!this.fresh?.has(item.uid);
    return html`<li class="item-wrap ${swipe ? "swiping" : ""}" data-uid=${item.uid}>
      ${swipe ? html`<span class="swipe-bg ${swipe.dx < 0 ? "left" : ""}">${this.t("list_delete")}</span>` : nothing}
      <div
        class="item ${done ? "done" : ""} ${this.info.can_update ? "" : "static"} ${this._flash === item.uid ? "flash" : ""}"
        style=${style}
        role="checkbox"
        aria-checked=${done ? "true" : "false"}
        tabindex="0"
        @click=${() => this._toggle(item)}
        @keydown=${(ev: KeyboardEvent) => {
          if ((ev.key === " " || ev.key === "Enter") && !renaming) {
            ev.preventDefault();
            this._toggle(item);
          }
        }}
        @pointerdown=${(ev: PointerEvent) => this._pointerDown(item, ev)}
        @pointermove=${this._pointerMove}
        @pointerup=${() => this._pointerUp(item)}
        @pointercancel=${this._pointerCancel}
        @pointerleave=${() => !this._swipe?.active && window.clearTimeout(this._pressTimer)}
        @contextmenu=${(ev: Event) => {
          ev.preventDefault();
          window.clearTimeout(this._pressTimer);
          if (this.info.can_update || this.info.can_delete) this._menu = item;
        }}
      >
        <span class="box">${done ? "✓" : ""}</span>
        ${renaming
          ? html`<input
              class="rename"
              .value=${renaming.text}
              maxlength="255"
              @click=${(ev: Event) => ev.stopPropagation()}
              @input=${(ev: Event) => (this._renaming = { ...renaming, text: (ev.target as HTMLInputElement).value })}
              @keydown=${(ev: KeyboardEvent) => {
                if (ev.key === "Enter") this._saveRename();
                if (ev.key === "Escape") this._renaming = null;
              }}
              @blur=${() => this._saveRename()}
            />`
          : html`<span class="summary">${item.summary}</span>`}
        ${fresh ? html`<span class="fresh" title=${this.t("list_new_items")}></span>` : nothing}
        ${item.pending ? html`<span class="pending">…</span>` : nothing}
      </div>
    </li>`;
  }

  private _renderMenu(item: TodoItem): TemplateResult {
    const done = item.status === "completed";
    return html`<div class="scrim" @click=${() => (this._menu = null)}>
      <div class="menu" @click=${(ev: Event) => ev.stopPropagation()}>
        <div class="menu-title">${item.summary}</div>
        ${this.info.can_update
          ? html`<button
                @click=${() => {
                  this._menu = null;
                  this._emit({ action: "toggle", uid: item.uid, done: !done });
                }}
              >
                ${done ? this.t("list_restore") : this.t("list_done")}
              </button>
              <button @click=${() => this._startRename(item)}>${this.t("list_rename")}</button>`
          : nothing}
        ${this.info.can_delete
          ? html`<button class="danger" @click=${() => this._remove([item])}>${this.t("list_delete")}</button>`
          : nothing}
      </div>
    </div>`;
  }

  protected render(): TemplateResult {
    const items = this.items;
    const open = items?.filter((i) => i.status !== "completed") ?? [];
    const done = items?.filter((i) => i.status === "completed") ?? [];
    return html`
      <header>
        ${this.narrow
          ? html`<button class="icon-btn" @click=${() => this._emit({ action: "back" })} aria-label=${this.t("back")}>
              <svg viewBox="0 0 24 24"><path d=${BACK}></path></svg>
            </button>`
          : nothing}
        <span class="avatar">${listIcon(this.info)}</span>
        <div class="title">
          <div class="name">${this.info.name}</div>
          <div class="sub">
            ${!this.info.available
              ? this.t("list_unavailable")
              : items === undefined
                ? ""
                : open.length
                  ? this.t("list_open_count", { count: String(open.length) })
                  : this.t("list_all_done")}
          </div>
        </div>
      </header>
      <div class="body">
        ${items === undefined
          ? nothing
          : html`
              ${open.length
                ? html`<ul>${repeat(open, (i) => i.uid, (i) => this._renderItem(i))}</ul>`
                : html`<p class="placeholder">${this.t("list_empty")}</p>`}
              ${done.length
                ? html`<div class="done-head">
                      <button class="fold" @click=${() => (this._showDone = !this._showDone)} aria-expanded=${this._showDone}>
                        <span class="chevron ${this._showDone ? "open" : ""}">▸</span>
                        ${this.t("list_completed", { count: String(done.length) })}
                      </button>
                      ${this._showDone && this.info.can_delete
                        ? html`<button class="link" @click=${() => this._emit({ action: "clear_completed" })}>
                            ${this.t("list_clear_completed")}
                          </button>`
                        : nothing}
                    </div>
                    ${this._showDone
                      ? html`<ul class="done-list">${repeat(done, (i) => i.uid, (i) => this._renderItem(i))}</ul>`
                      : nothing}`
                : nothing}
            `}
        ${this.info.can_update || this.info.can_delete
          ? html`<p class="hint">${this.t(this.info.can_delete ? "list_hint" : "list_hint_no_delete")}</p>`
          : nothing}
      </div>
      ${this._undo
        ? html`<div class="undo">
            <span>${this.t("list_deleted", { item: this._undo.map((i) => i.summary).join(", ") })}</span>
            <button @click=${this._restoreRemoved}>${this.t("list_undo")}</button>
          </div>`
        : nothing}
      ${this.info.can_add && this.info.available ? this._renderSuggestions() : nothing}
      ${this.info.can_add && this.info.available
        ? html`<form
            class="composer"
            @submit=${(ev: Event) => {
              ev.preventDefault();
              this._add();
            }}
          >
            <input
              .value=${this._draft}
              placeholder=${this.t("list_add_placeholder")}
              enterkeyhint="done"
              maxlength="2000"
              @input=${(ev: Event) => (this._draft = (ev.target as HTMLInputElement).value)}
              @paste=${(ev: ClipboardEvent) => {
                // Pasting several lines adds them all.
                const text = ev.clipboardData?.getData("text") ?? "";
                if (text.includes("\n")) {
                  ev.preventDefault();
                  this._emit({ action: "add", text });
                }
              }}
            />
            <button class="send" type="submit" ?disabled=${!this._draft.trim()} aria-label=${this.t("list_add")}>
              <svg viewBox="0 0 24 24"><path d=${SEND}></path></svg>
            </button>
          </form>`
        : nothing}
      ${this._menu ? this._renderMenu(this._menu) : nothing}
    `;
  }

  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
      color: var(--fc-text);
      font-family: var(--fc-font);
      background: var(--fc-bg);
      position: relative;
    }
    * {
      box-sizing: border-box;
    }
    button {
      font: inherit;
      color: inherit;
      background: none;
      border: none;
      padding: 0;
      cursor: pointer;
    }
    svg {
      width: 24px;
      height: 24px;
      fill: currentColor;
    }
    header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px;
      min-height: 56px;
      background: var(--fc-header-bg);
      color: var(--fc-header-fg);
      border-bottom: 1px solid var(--fc-divider);
    }
    .icon-btn {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
    }
    .icon-btn:hover {
      background: rgba(127, 127, 127, 0.15);
    }
    .avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      flex: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      background: var(--fc-surface);
      margin-left: 4px;
    }
    .title {
      min-width: 0;
      flex: 1;
    }
    .name {
      font-weight: 600;
      font-size: 17px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sub {
      font-size: 13px;
      opacity: 0.75;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .body {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 8px 0 16px;
      user-select: none;
      -webkit-user-select: none;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .item-wrap {
      position: relative;
      overflow: hidden;
    }
    .swipe-bg {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      padding: 0 20px;
      background: var(--fc-danger);
      color: #fff;
      font-weight: 600;
    }
    .swipe-bg.left {
      justify-content: flex-end;
    }
    .item {
      position: relative;
      display: flex;
      align-items: center;
      gap: 14px;
      min-height: 52px;
      padding: 10px 16px;
      background: var(--fc-bg);
      border-bottom: 1px solid var(--fc-divider);
      cursor: pointer;
      touch-action: pan-y;
      outline: none;
    }
    .item.static {
      cursor: default;
    }
    .item:focus-visible {
      background: var(--fc-surface);
    }
    @media (hover: hover) {
      .item:hover {
        background: var(--fc-surface);
      }
    }
    .box {
      flex: none;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 2px solid var(--fc-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 700;
      color: var(--fc-accent-fg);
    }
    .item.done .box {
      background: var(--fc-accent);
      opacity: 0.7;
    }
    .summary {
      flex: 1;
      min-width: 0;
      font-size: 16px;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }
    .item.done .summary {
      text-decoration: line-through;
      opacity: 0.6;
    }
    .fresh {
      flex: none;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--fc-unread, var(--fc-accent));
    }
    .item.flash {
      animation: flash 1.4s ease-out;
    }
    @keyframes flash {
      0%,
      40% {
        background: color-mix(in srgb, var(--fc-accent) 30%, var(--fc-bg));
      }
      100% {
        background: var(--fc-bg);
      }
    }
    .suggestions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 8px 8px 2px;
      background: var(--fc-composer-bg);
      border-top: 1px solid var(--fc-divider);
      max-height: 116px;
      overflow-y: auto;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      max-width: 100%;
      padding: 6px 12px;
      border-radius: 16px;
      font-size: 14px;
      border: 1px solid var(--fc-divider);
      background: var(--fc-bg);
    }
    .chip.restore {
      border-color: var(--fc-accent);
    }
    .chip.exists {
      opacity: 0.75;
    }
    .chip-icon {
      font-weight: 700;
      color: var(--fc-accent);
    }
    .chip-text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .chip-note {
      font-size: 12px;
      opacity: 0.65;
      white-space: nowrap;
    }
    .pending {
      opacity: 0.6;
    }
    .rename {
      flex: 1;
      min-width: 0;
      font: inherit;
      font-size: 16px;
      padding: 6px 10px;
      border: 1px solid var(--fc-accent);
      border-radius: 8px;
      background: var(--fc-bg);
      color: var(--fc-text);
      outline: none;
      user-select: text;
      -webkit-user-select: text;
    }
    .placeholder,
    .hint {
      text-align: center;
      opacity: 0.6;
      padding: 16px 24px;
      margin: 0;
    }
    .hint {
      font-size: 12px;
      opacity: 0.5;
    }
    .done-head {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 14px 16px 6px;
    }
    .fold {
      flex: 1;
      text-align: left;
      font-weight: 600;
      opacity: 0.8;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .chevron {
      display: inline-block;
      transition: transform 0.15s;
    }
    .chevron.open {
      transform: rotate(90deg);
    }
    .link {
      color: var(--fc-danger);
      font-size: 14px;
      white-space: nowrap;
    }
    .undo {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 8px 8px;
      padding: 10px 14px;
      border-radius: 10px;
      background: #323232;
      color: #fff;
      font-size: 14px;
    }
    .undo span {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .undo button {
      color: #8ab4f8;
      font-weight: 600;
      text-transform: uppercase;
    }
    .composer {
      display: flex;
      gap: 6px;
      align-items: center;
      padding: 6px 8px;
      padding-bottom: max(6px, env(safe-area-inset-bottom));
      background: var(--fc-composer-bg);
      border-top: 1px solid var(--fc-divider);
      margin: 0;
    }
    .composer input {
      flex: 1;
      min-width: 0;
      border: 1px solid var(--fc-divider);
      border-radius: 20px;
      padding: 9px 14px;
      font: inherit;
      font-size: 16px;
      background: var(--fc-bg);
      color: var(--fc-text);
      outline: none;
    }
    .composer .send {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--fc-accent);
      color: var(--fc-accent-fg);
      flex: none;
    }
    .composer .send:disabled {
      opacity: 0.5;
      cursor: default;
    }
    .scrim {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 5;
    }
    .menu {
      background: var(--fc-bg);
      border-radius: 12px;
      min-width: 220px;
      max-width: min(320px, 90%);
      overflow: hidden;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.3);
    }
    .menu-title {
      padding: 12px 16px;
      font-weight: 600;
      border-bottom: 1px solid var(--fc-divider);
      overflow-wrap: anywhere;
    }
    .menu button {
      display: block;
      width: 100%;
      text-align: left;
      padding: 12px 16px;
    }
    .menu button:hover {
      background: var(--fc-surface);
    }
    .menu button.danger {
      color: var(--fc-danger);
    }
  `;
}

if (!customElements.get("family-chat-list")) customElements.define("family-chat-list", FamilyChatList);
