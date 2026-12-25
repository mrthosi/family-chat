import { i as u, n as p, m as f, A as a, b as n, l as m, c as h, a as g } from "./panel-C8CUrUZL.js";
const _ = "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z", x = "M2,21L23,12L2,3V10L17,12L2,14V21Z", b = 450, w = 0.35, v = 6e3, d = class d extends u {
  constructor() {
    super(...arguments), this.fresh = null, this._flash = null, this.narrow = !1, this._draft = "", this._showDone = !1, this._menu = null, this._renaming = null, this._swipe = null, this._undo = null, this._suppressClick = !1;
  }
  disconnectedCallback() {
    super.disconnectedCallback(), window.clearTimeout(this._undoTimer), window.clearTimeout(this._pressTimer);
  }
  willUpdate(t) {
    t.has("info") && t.get("info")?.entity_id !== this.info?.entity_id && (this._draft = "", this._menu = null, this._renaming = null, this._showDone = !1, this._undo = null);
  }
  _emit(t) {
    this.dispatchEvent(new CustomEvent("list-action", { detail: t, bubbles: !0, composed: !0 }));
  }
  // -- adding ---------------------------------------------------------------
  _add() {
    const t = this._draft.trim();
    t && (this._draft = "", this._emit({ action: "add", text: t }), this.renderRoot.querySelector(".composer input")?.focus());
  }
  /** Existing items like the one being typed, so it can be put back instead. */
  _suggestions() {
    const t = p(this._draft), e = f(this.items ?? [], this._draft, 8), s = e.filter((r) => r.status === "completed"), i = e.filter((r) => r.status !== "completed"), l = (r) => p(r.summary) === t ? 0 : 1;
    return [...s.sort((r, o) => l(r) - l(o)), ...i.sort((r, o) => l(r) - l(o))].slice(0, 6);
  }
  _pickSuggestion(t) {
    if (this._draft = "", t.status === "completed") {
      this.info.can_update ? this._emit({ action: "toggle", uid: t.uid, done: !1 }) : this._emit({ action: "add", text: t.summary });
      return;
    }
    this._flash = t.uid, this.updateComplete.then(
      () => this.renderRoot.querySelector(`[data-uid="${CSS.escape(t.uid)}"]`)?.scrollIntoView({ block: "nearest" })
    ), window.setTimeout(() => {
      this._flash === t.uid && (this._flash = null);
    }, 1500);
  }
  _renderSuggestions() {
    const t = this._suggestions();
    return t.length ? n`<div class="suggestions">
      ${t.map((e) => {
      const s = e.status === "completed";
      return n`<button
          type="button"
          class="chip ${s ? "restore" : "exists"}"
          title=${s ? this.t("list_suggest_restore") : this.t("list_suggest_exists")}
          @pointerdown=${(i) => i.preventDefault()}
          @click=${() => this._pickSuggestion(e)}
        >
          <span class="chip-icon">${s ? "↺" : "✓"}</span>
          <span class="chip-text">${e.summary}</span>
          <span class="chip-note">${s ? this.t("list_suggest_restore") : this.t("list_suggest_exists")}</span>
        </button>`;
    })}
    </div>` : a;
  }
  // -- items ----------------------------------------------------------------
  _toggle(t) {
    if (this._suppressClick) {
      this._suppressClick = !1;
      return;
    }
    !this.info.can_update || this._renaming?.uid === t.uid || (navigator.vibrate?.(8), this._emit({ action: "toggle", uid: t.uid, done: t.status !== "completed" }));
  }
  _remove(t) {
    this._menu = null, t.length && (this._emit({ action: "remove", items: t }), this._undo = t, window.clearTimeout(this._undoTimer), this._undoTimer = window.setTimeout(() => this._undo = null, v));
  }
  _restoreRemoved() {
    const t = this._undo;
    this._undo = null, window.clearTimeout(this._undoTimer), t?.length && this._emit({ action: "add", text: t.map((e) => e.summary).join(`
`) });
  }
  _startRename(t) {
    this._menu = null, this._renaming = { uid: t.uid, text: t.summary }, this.updateComplete.then(() => {
      const e = this.renderRoot.querySelector(".rename");
      e?.focus(), e?.select();
    });
  }
  _saveRename() {
    const t = this._renaming;
    if (this._renaming = null, !t) return;
    const e = this.items?.find((i) => i.uid === t.uid), s = t.text.trim();
    s && e && s !== e.summary && this._emit({ action: "rename", uid: t.uid, text: s });
  }
  // -- long press and swipe ---------------------------------------------------
  _pointerDown(t, e) {
    if (!(e.button > 0 || this._renaming) && (window.clearTimeout(this._pressTimer), (this.info.can_update || this.info.can_delete) && (this._pressTimer = window.setTimeout(() => {
      this._suppressClick = !0, this._swipe = null, this._menu = t, navigator.vibrate?.(10);
    }, b)), this.info.can_delete)) {
      const s = e.currentTarget;
      this._swipe = { uid: t.uid, startX: e.clientX, startY: e.clientY, dx: 0, active: !1, width: s.offsetWidth };
    }
  }
  _pointerMove(t) {
    const e = this._swipe;
    if (!e) return;
    const s = t.clientX - e.startX, i = t.clientY - e.startY;
    if (!e.active) {
      if (Math.abs(i) > 12) {
        this._swipe = null, window.clearTimeout(this._pressTimer);
        return;
      }
      if (Math.abs(s) < 12) return;
      window.clearTimeout(this._pressTimer), t.currentTarget.setPointerCapture?.(t.pointerId);
    }
    this._swipe = { ...e, dx: s, active: !0 };
  }
  _pointerUp(t) {
    window.clearTimeout(this._pressTimer);
    const e = this._swipe;
    this._swipe = null, e?.active && (this._suppressClick = !0, window.setTimeout(() => this._suppressClick = !1, 0), Math.abs(e.dx) > e.width * w && this._remove([t]));
  }
  _pointerCancel() {
    window.clearTimeout(this._pressTimer), this._swipe = null;
  }
  // -- rendering ----------------------------------------------------------------
  _renderItem(t) {
    const e = t.status === "completed", s = this._swipe?.uid === t.uid && this._swipe.active ? this._swipe : null, i = this._renaming?.uid === t.uid ? this._renaming : null, l = s ? `transform:translateX(${s.dx}px);opacity:${Math.max(0.3, 1 - Math.abs(s.dx) / s.width)}` : "", r = !e && !!this.fresh?.has(t.uid);
    return n`<li class="item-wrap ${s ? "swiping" : ""}" data-uid=${t.uid}>
      ${s ? n`<span class="swipe-bg ${s.dx < 0 ? "left" : ""}">${this.t("list_delete")}</span>` : a}
      <div
        class="item ${e ? "done" : ""} ${this.info.can_update ? "" : "static"} ${this._flash === t.uid ? "flash" : ""}"
        style=${l}
        role="checkbox"
        aria-checked=${e ? "true" : "false"}
        tabindex="0"
        @click=${() => this._toggle(t)}
        @keydown=${(o) => {
      (o.key === " " || o.key === "Enter") && !i && (o.preventDefault(), this._toggle(t));
    }}
        @pointerdown=${(o) => this._pointerDown(t, o)}
        @pointermove=${this._pointerMove}
        @pointerup=${() => this._pointerUp(t)}
        @pointercancel=${this._pointerCancel}
        @pointerleave=${() => !this._swipe?.active && window.clearTimeout(this._pressTimer)}
        @contextmenu=${(o) => {
      o.preventDefault(), window.clearTimeout(this._pressTimer), (this.info.can_update || this.info.can_delete) && (this._menu = t);
    }}
      >
        <span class="box">${e ? "✓" : ""}</span>
        ${i ? n`<input
              class="rename"
              .value=${i.text}
              maxlength="255"
              @click=${(o) => o.stopPropagation()}
              @input=${(o) => this._renaming = { ...i, text: o.target.value }}
              @keydown=${(o) => {
      o.key === "Enter" && this._saveRename(), o.key === "Escape" && (this._renaming = null);
    }}
              @blur=${() => this._saveRename()}
            />` : n`<span class="summary">${t.summary}</span>`}
        ${r ? n`<span class="fresh" title=${this.t("list_new_items")}></span>` : a}
        ${t.pending ? n`<span class="pending">…</span>` : a}
      </div>
    </li>`;
  }
  _renderMenu(t) {
    const e = t.status === "completed";
    return n`<div class="scrim" @click=${() => this._menu = null}>
      <div class="menu" @click=${(s) => s.stopPropagation()}>
        <div class="menu-title">${t.summary}</div>
        ${this.info.can_update ? n`<button
                @click=${() => {
      this._menu = null, this._emit({ action: "toggle", uid: t.uid, done: !e });
    }}
              >
                ${e ? this.t("list_restore") : this.t("list_done")}
              </button>
              <button @click=${() => this._startRename(t)}>${this.t("list_rename")}</button>` : a}
        ${this.info.can_delete ? n`<button class="danger" @click=${() => this._remove([t])}>${this.t("list_delete")}</button>` : a}
      </div>
    </div>`;
  }
  render() {
    const t = this.items, e = t?.filter((i) => i.status !== "completed") ?? [], s = t?.filter((i) => i.status === "completed") ?? [];
    return n`
      <header>
        ${this.narrow ? n`<button class="icon-btn" @click=${() => this._emit({ action: "back" })} aria-label=${this.t("back")}>
              <svg viewBox="0 0 24 24"><path d=${_}></path></svg>
            </button>` : a}
        <span class="avatar">${m(this.info)}</span>
        <div class="title">
          <div class="name">${this.info.name}</div>
          <div class="sub">
            ${this.info.available ? t === void 0 ? "" : e.length ? this.t("list_open_count", { count: String(e.length) }) : this.t("list_all_done") : this.t("list_unavailable")}
          </div>
        </div>
      </header>
      <div class="body">
        ${t === void 0 ? a : n`
              ${e.length ? n`<ul>${h(e, (i) => i.uid, (i) => this._renderItem(i))}</ul>` : n`<p class="placeholder">${this.t("list_empty")}</p>`}
              ${s.length ? n`<div class="done-head">
                      <button class="fold" @click=${() => this._showDone = !this._showDone} aria-expanded=${this._showDone}>
                        <span class="chevron ${this._showDone ? "open" : ""}">▸</span>
                        ${this.t("list_completed", { count: String(s.length) })}
                      </button>
                      ${this._showDone && this.info.can_delete ? n`<button class="link" @click=${() => this._emit({ action: "clear_completed" })}>
                            ${this.t("list_clear_completed")}
                          </button>` : a}
                    </div>
                    ${this._showDone ? n`<ul class="done-list">${h(s, (i) => i.uid, (i) => this._renderItem(i))}</ul>` : a}` : a}
            `}
        ${this.info.can_update || this.info.can_delete ? n`<p class="hint">${this.t(this.info.can_delete ? "list_hint" : "list_hint_no_delete")}</p>` : a}
      </div>
      ${this._undo ? n`<div class="undo">
            <span>${this.t("list_deleted", { item: this._undo.map((i) => i.summary).join(", ") })}</span>
            <button @click=${this._restoreRemoved}>${this.t("list_undo")}</button>
          </div>` : a}
      ${this.info.can_add && this.info.available ? this._renderSuggestions() : a}
      ${this.info.can_add && this.info.available ? n`<form
            class="composer"
            @submit=${(i) => {
      i.preventDefault(), this._add();
    }}
          >
            <input
              .value=${this._draft}
              placeholder=${this.t("list_add_placeholder")}
              enterkeyhint="done"
              maxlength="2000"
              @input=${(i) => this._draft = i.target.value}
              @paste=${(i) => {
      const l = i.clipboardData?.getData("text") ?? "";
      l.includes(`
`) && (i.preventDefault(), this._emit({ action: "add", text: l }));
    }}
            />
            <button class="send" type="submit" ?disabled=${!this._draft.trim()} aria-label=${this.t("list_add")}>
              <svg viewBox="0 0 24 24"><path d=${x}></path></svg>
            </button>
          </form>` : a}
      ${this._menu ? this._renderMenu(this._menu) : a}
    `;
  }
};
d.properties = {
  info: { attribute: !1 },
  items: { attribute: !1 },
  fresh: { attribute: !1 },
  t: { attribute: !1 },
  narrow: { type: Boolean },
  _draft: { state: !0 },
  _showDone: { state: !0 },
  _menu: { state: !0 },
  _renaming: { state: !0 },
  _swipe: { state: !0 },
  _undo: { state: !0 },
  _flash: { state: !0 }
}, d.styles = g`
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
let c = d;
customElements.get("family-chat-list") || customElements.define("family-chat-list", c);
export {
  c as FamilyChatList
};
