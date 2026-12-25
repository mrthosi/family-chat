import { i as x, h as d, d as n, M as m, e as g, A as c, b as i, t as _, a as v } from "./panel-DZKJ5bXb.js";
const $ = "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z", k = [
  { id: "background", label: "theme_background" },
  { id: "out", label: "theme_out" },
  { id: "out2", label: "theme_out2" },
  { id: "in", label: "theme_in" },
  { id: "header", label: "theme_header" },
  { id: "accent", label: "theme_accent" }
], w = [
  { id: "none", label: "theme_pattern_none" },
  { id: "dots", label: "theme_pattern_dots" },
  { id: "glow", label: "theme_pattern_glow" }
], y = [
  "#ffffff",
  "#f2f2f7",
  "#fff4d6",
  "#ffe3ec",
  "#e3f0ff",
  "#e2f7e1",
  "#ffcc00",
  "#ff9500",
  "#ff3b30",
  "#ff2d78",
  "#af52de",
  "#5e5ce6",
  "#0a84ff",
  "#30b0c7",
  "#00a884",
  "#34c759",
  "#8d6e63",
  "#8e8e93",
  "#3a3a3c",
  "#1b2a41",
  "#23273d",
  "#3b1f3d",
  "#123524",
  "#000000"
], l = class l extends x {
  constructor() {
    super(...arguments), this.busy = !1, this._field = null, this._hsl = [0, 0, 0];
  }
  willUpdate(e) {
    e.has("draft") && (this._theme = this.draft);
  }
  _emit(e) {
    this.dispatchEvent(new CustomEvent("theme-action", { detail: e }));
  }
  _back() {
    this._theme !== this.draft && !window.confirm(this.t("theme_confirm_discard")) || this._emit({ action: "back" });
  }
  _delete() {
    window.confirm(this.t("theme_confirm_delete")) && this._emit({ action: "delete", id: this._theme.id });
  }
  _setStyle(e) {
    this._theme = { ...this._theme, style: { ...this._theme.style, ...e } };
  }
  _color(e) {
    return this._theme.style[e] ?? this._theme.style.out;
  }
  _openField(e) {
    this._field = this._field === e ? null : e, this._hsl = d(this._color(e));
  }
  _pick(e, r) {
    this._hsl = d(r), this._setStyle({ [e]: r });
  }
  _slide(e, r, a) {
    const t = [...this._hsl];
    t[r] = Number(a.target.value), this._hsl = t, this._setStyle({ [e]: n(t) });
  }
  render() {
    const { name: e, shared: r, style: a } = this._theme;
    return i`
      <header>
        <button class="icon-btn" aria-label=${this.t("cancel")} @click=${this._back}>
          <svg viewBox="0 0 24 24"><path d=${$} /></svg>
        </button>
        <b>${this.t(this._theme.id ? "theme_edit" : "theme_new")}</b>
        <button
          class="btn save"
          ?disabled=${!e.trim() || this.busy}
          @click=${() => this._emit({ action: "save", draft: { ...this._theme, name: e.trim() } })}
        >
          ${this.t("save")}
        </button>
      </header>
      ${this._preview(a)}
      <div class="controls">
        <input
          class="name"
          type="text"
          maxlength=${m}
          placeholder=${this.t("theme_name")}
          aria-label=${this.t("theme_name")}
          .value=${e}
          @input=${(t) => this._theme = { ...this._theme, name: t.target.value }}
        />
        <h3>${this.t("theme_colors")}</h3>
        ${k.map((t) => this._colorRow(t.id, this.t(t.label)))}
        <h3>${this.t("theme_pattern")}</h3>
        <div class="chips">
          ${w.map(
      (t) => i`<button
              class="chip ${a.pattern === t.id ? "on" : ""}"
              @click=${() => this._setStyle({ pattern: t.id })}
            >
              ${this.t(t.label)}
            </button>`
    )}
        </div>
        <h3>${this.t("theme_radius")}</h3>
        <input
          class="slider"
          type="range"
          min="0"
          max=${g}
          aria-label=${this.t("theme_radius")}
          .value=${String(a.radius)}
          @input=${(t) => this._setStyle({ radius: Number(t.target.value) })}
        />
        <h3>${this.t("theme_sharing")}</h3>
        <label class="share">
          <input
            type="checkbox"
            .checked=${r}
            @change=${(t) => this._theme = { ...this._theme, shared: t.target.checked }}
          />
          ${this.t("theme_share")}
        </label>
        <p class="hint">${this.t("theme_share_hint")}</p>
        ${this._theme.id ? i`<button class="btn danger" ?disabled=${this.busy} @click=${this._delete}>${this.t("theme_delete")}</button>` : c}
      </div>
    `;
  }
  _preview(e) {
    return i`<div class="preview" style=${_(e)} aria-hidden="true">
      <div class="p-header">${this._theme.name.trim() || this.t("theme_name")}<span class="p-badge">2</span></div>
      <div class="p-chat">
        <span class="p-sender">${this.t("theme_sample_sender")}</span>
        <div class="p-bubble">${this.t("theme_sample_in")}</div>
        <div class="p-bubble out">${this.t("theme_sample_out")}</div>
      </div>
      <div class="p-composer"><span>${this.t("message_placeholder")}</span><i></i></div>
    </div>`;
  }
  _colorRow(e, r) {
    const a = this._field === e, t = this._color(e), o = e === "out2" && this._theme.style.out2 === null;
    return i`
      <button class="color-row" aria-expanded=${a} @click=${() => this._openField(e)}>
        <span>${r}</span>
        ${o ? i`<small>${this.t("theme_out2_none")}</small>` : i`<i style="background:${t}"></i>`}
      </button>
      ${a ? this._picker(e, t, o) : c}
    `;
  }
  _picker(e, r, a) {
    const [t, o, p] = this._hsl, f = [
      { label: "theme_hue", max: 359, track: "red, yellow, lime, cyan, blue, magenta, red" },
      { label: "theme_saturation", max: 100, track: `${n([t, 0, p])}, ${n([t, 100, p])}` },
      { label: "theme_lightness", max: 100, track: `#000, ${n([t, o, 50])}, #fff` }
    ];
    return i`<div class="picker">
      ${e === "out2" ? i`<button
            class="chip ${a ? "on" : ""}"
            @click=${() => {
      this._setStyle({ out2: null }), this._hsl = d(this._theme.style.out);
    }}
          >
            ${this.t("theme_out2_none")}
          </button>` : c}
      <div class="palette">
        ${y.map(
      (s) => i`<button
            class=${!a && s === r ? "on" : ""}
            style="background:${s}"
            aria-label=${s}
            @click=${() => this._pick(e, s)}
          ></button>`
    )}
      </div>
      ${f.map(
      (s, b) => i`<label
          >${this.t(s.label)}
          <input
            class="slider"
            type="range"
            min="0"
            max=${s.max}
            style="background:linear-gradient(to right, ${s.track})"
            .value=${String(this._hsl[b])}
            @input=${(u) => this._slide(e, b, u)}
        /></label>`
    )}
    </div>`;
  }
};
l.properties = {
  draft: { attribute: !1 },
  t: { attribute: !1 },
  busy: { type: Boolean },
  _theme: { state: !0 },
  _field: { state: !0 },
  _hsl: { state: !0 }
}, l.styles = v`
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      color: var(--fc-text);
      background: var(--fc-bg);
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
    button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    header {
      flex: none;
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 56px;
      padding: 6px 12px 6px 8px;
      padding-top: max(6px, env(safe-area-inset-top));
      background: var(--fc-header-bg);
      color: var(--fc-header-fg);
      border-bottom: 1px solid var(--fc-divider);
    }
    header b {
      flex: 1;
      font-size: 17px;
    }
    .icon-btn {
      width: 40px;
      height: 40px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .icon-btn svg {
      width: 24px;
      height: 24px;
      fill: currentColor;
    }
    .btn {
      padding: 9px 18px;
      border-radius: 20px;
      font-weight: 600;
    }
    .btn.save {
      background: var(--fc-accent);
      color: var(--fc-accent-fg);
    }
    .btn.danger {
      display: block;
      margin: 20px 0 0;
      padding-left: 0;
      color: var(--fc-danger);
    }

    .preview {
      flex: none;
      width: calc(100% - 32px);
      max-width: 420px;
      margin: 12px auto;
      border: 1px solid var(--fc-divider);
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.18);
    }
    .p-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      font-weight: 600;
      overflow-wrap: anywhere;
      background: var(--fc-header-bg);
      color: var(--fc-header-fg);
    }
    .p-badge {
      flex: none;
      min-width: 20px;
      padding: 2px 6px;
      border-radius: 10px;
      font-size: 12px;
      text-align: center;
      background: var(--fc-unread);
      color: var(--fc-unread-fg);
    }
    .p-chat {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
      padding: 10px 12px;
      background-color: var(--fc-chat-bg);
      background-image: var(--fc-chat-pattern);
      background-size: var(--fc-chat-pattern-size);
    }
    .p-sender {
      margin: 0 12px -4px;
      font-size: 12px;
      color: var(--fc-chat-muted);
    }
    .p-bubble {
      max-width: 80%;
      padding: 7px 12px;
      border-radius: var(--fc-radius);
      background: var(--fc-in-bg);
      color: var(--fc-in-fg);
      box-shadow: 0 1px 0.5px rgba(0, 0, 0, 0.08);
    }
    .p-bubble.out {
      align-self: flex-end;
      background: var(--fc-out-bg);
      color: var(--fc-out-fg);
    }
    .p-composer {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: var(--fc-composer-bg);
    }
    .p-composer span {
      flex: 1;
      padding: 5px 12px;
      border-radius: 16px;
      font-size: 14px;
      background: var(--fc-bg);
      color: var(--fc-muted);
    }
    .p-composer i {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--fc-accent);
    }

    .controls {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      width: 100%;
      max-width: 560px;
      margin: 0 auto;
      padding: 4px 16px max(24px, env(safe-area-inset-bottom));
    }
    h3 {
      margin: 18px 0 6px;
      font-size: 13px;
      text-transform: uppercase;
      color: var(--fc-muted);
    }
    .name {
      width: 100%;
      padding: 10px 12px;
      font: inherit;
      border-radius: 10px;
      border: 1px solid var(--fc-divider);
      background: var(--fc-surface);
      color: var(--fc-text);
    }
    .color-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      min-height: 46px;
      text-align: left;
      border-bottom: 1px solid var(--fc-divider);
    }
    .color-row small {
      color: var(--fc-muted);
    }
    .color-row i {
      width: 44px;
      height: 28px;
      border-radius: 8px;
      border: 1px solid var(--fc-divider);
    }
    .picker {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 12px;
      padding: 12px 0 16px;
      border-bottom: 1px solid var(--fc-divider);
    }
    .picker .chip {
      align-self: flex-start;
    }
    .picker label {
      font-size: 13px;
      color: var(--fc-muted);
    }
    .palette {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(38px, 1fr));
      gap: 8px;
    }
    .palette button {
      height: 34px;
      border-radius: 8px;
      border: 1px solid var(--fc-divider);
    }
    .palette button.on {
      outline: 3px solid var(--fc-accent);
      outline-offset: 1px;
    }
    .slider {
      -webkit-appearance: none;
      appearance: none;
      display: block;
      width: 100%;
      height: 16px;
      margin: 10px 0 6px;
      border-radius: 8px;
      background: var(--fc-divider);
      touch-action: pan-y;
    }
    .slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1px solid rgba(0, 0, 0, 0.25);
      background: #fff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
    }
    .slider::-moz-range-thumb {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1px solid rgba(0, 0, 0, 0.25);
      background: #fff;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .chip {
      padding: 7px 14px;
      border-radius: 16px;
      border: 1px solid var(--fc-divider);
      font-size: 14px;
    }
    .chip.on {
      background: var(--fc-accent);
      border-color: var(--fc-accent);
      color: var(--fc-accent-fg);
    }
    .share {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 6px 0;
    }
    .share input {
      width: 20px;
      height: 20px;
      accent-color: var(--fc-accent);
    }
    .hint {
      margin: 0;
      font-size: 13px;
      color: var(--fc-muted);
    }
  `;
let h = l;
customElements.get("family-chat-theme-editor") || customElements.define("family-chat-theme-editor", h);
export {
  h as FamilyChatThemeEditor
};
