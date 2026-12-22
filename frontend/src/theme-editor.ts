import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import type { StringKey, Translate } from "./i18n";
import { MAX_THEME_NAME_LENGTH, MAX_THEME_RADIUS, hexToHsl, hslToHex, themeCss, type Hsl } from "./themes";
import type { CustomTheme, ThemeStyle } from "./types";

const BACK = "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z";

type ColorField = "background" | "header" | "out" | "out2" | "in" | "accent";

const FIELDS: { id: ColorField; label: StringKey }[] = [
  { id: "background", label: "theme_background" },
  { id: "out", label: "theme_out" },
  { id: "out2", label: "theme_out2" },
  { id: "in", label: "theme_in" },
  { id: "header", label: "theme_header" },
  { id: "accent", label: "theme_accent" },
];

const PATTERNS: { id: ThemeStyle["pattern"]; label: StringKey }[] = [
  { id: "none", label: "theme_pattern_none" },
  { id: "dots", label: "theme_pattern_dots" },
  { id: "glow", label: "theme_pattern_glow" },
];

// prettier-ignore
const PALETTE = [
  "#ffffff", "#f2f2f7", "#fff4d6", "#ffe3ec", "#e3f0ff", "#e2f7e1",
  "#ffcc00", "#ff9500", "#ff3b30", "#ff2d78", "#af52de", "#5e5ce6",
  "#0a84ff", "#30b0c7", "#00a884", "#34c759", "#8d6e63", "#8e8e93",
  "#3a3a3c", "#1b2a41", "#23273d", "#3b1f3d", "#123524", "#000000",
];

/** What the editor works on: a new theme has no id yet. */
export type ThemeDraft = Omit<CustomTheme, "id" | "owner_id"> & { id?: string };

export type ThemeAction = { action: "save"; draft: ThemeDraft } | { action: "delete"; id: string } | { action: "back" };

/**
 * Full screen editor of a user-made theme: a small sample chat on top follows
 * every change. The panel does the server calls; this only shows and asks.
 *
 * Colors are set with a palette and sliders rather than the browser's color
 * input, which works the same in every phone app's web view.
 */
export class FamilyChatThemeEditor extends LitElement {
  static properties = {
    draft: { attribute: false },
    t: { attribute: false },
    busy: { type: Boolean },
    _theme: { state: true },
    _field: { state: true },
    _hsl: { state: true },
  };

  draft!: ThemeDraft;
  t!: Translate;
  busy = false;
  private _theme!: ThemeDraft;
  private _field: ColorField | null = null;
  /** Slider positions; kept apart from the color, as gray has no hue. */
  private _hsl: Hsl = [0, 0, 0];

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("draft")) this._theme = this.draft;
  }

  private _emit(detail: ThemeAction): void {
    this.dispatchEvent(new CustomEvent("theme-action", { detail }));
  }

  private _back(): void {
    if (this._theme !== this.draft && !window.confirm(this.t("theme_confirm_discard"))) return;
    this._emit({ action: "back" });
  }

  private _delete(): void {
    if (window.confirm(this.t("theme_confirm_delete"))) this._emit({ action: "delete", id: this._theme.id! });
  }

  private _setStyle(changes: Partial<ThemeStyle>): void {
    this._theme = { ...this._theme, style: { ...this._theme.style, ...changes } };
  }

  private _color(field: ColorField): string {
    return this._theme.style[field] ?? this._theme.style.out;
  }

  private _openField(field: ColorField): void {
    this._field = this._field === field ? null : field;
    this._hsl = hexToHsl(this._color(field));
  }

  private _pick(field: ColorField, color: string): void {
    this._hsl = hexToHsl(color);
    this._setStyle({ [field]: color });
  }

  private _slide(field: ColorField, index: number, ev: Event): void {
    const hsl = [...this._hsl] as Hsl;
    hsl[index] = Number((ev.target as HTMLInputElement).value);
    this._hsl = hsl;
    this._setStyle({ [field]: hslToHex(hsl) });
  }

  protected render(): TemplateResult {
    const { name, shared, style } = this._theme;
    return html`
      <header>
        <button class="icon-btn" aria-label=${this.t("cancel")} @click=${this._back}>
          <svg viewBox="0 0 24 24"><path d=${BACK} /></svg>
        </button>
        <b>${this.t(this._theme.id ? "theme_edit" : "theme_new")}</b>
        <button
          class="btn save"
          ?disabled=${!name.trim() || this.busy}
          @click=${() => this._emit({ action: "save", draft: { ...this._theme, name: name.trim() } })}
        >
          ${this.t("save")}
        </button>
      </header>
      ${this._preview(style)}
      <div class="controls">
        <input
          class="name"
          type="text"
          maxlength=${MAX_THEME_NAME_LENGTH}
          placeholder=${this.t("theme_name")}
          aria-label=${this.t("theme_name")}
          .value=${name}
          @input=${(ev: Event) => (this._theme = { ...this._theme, name: (ev.target as HTMLInputElement).value })}
        />
        <h3>${this.t("theme_colors")}</h3>
        ${FIELDS.map((field) => this._colorRow(field.id, this.t(field.label)))}
        <h3>${this.t("theme_pattern")}</h3>
        <div class="chips">
          ${PATTERNS.map(
            (pattern) => html`<button
              class="chip ${style.pattern === pattern.id ? "on" : ""}"
              @click=${() => this._setStyle({ pattern: pattern.id })}
            >
              ${this.t(pattern.label)}
            </button>`,
          )}
        </div>
        <h3>${this.t("theme_radius")}</h3>
        <input
          class="slider"
          type="range"
          min="0"
          max=${MAX_THEME_RADIUS}
          aria-label=${this.t("theme_radius")}
          .value=${String(style.radius)}
          @input=${(ev: Event) => this._setStyle({ radius: Number((ev.target as HTMLInputElement).value) })}
        />
        <h3>${this.t("theme_sharing")}</h3>
        <label class="share">
          <input
            type="checkbox"
            .checked=${shared}
            @change=${(ev: Event) => (this._theme = { ...this._theme, shared: (ev.target as HTMLInputElement).checked })}
          />
          ${this.t("theme_share")}
        </label>
        <p class="hint">${this.t("theme_share_hint")}</p>
        ${this._theme.id
          ? html`<button class="btn danger" ?disabled=${this.busy} @click=${this._delete}>${this.t("theme_delete")}</button>`
          : nothing}
      </div>
    `;
  }

  private _preview(style: ThemeStyle): TemplateResult {
    return html`<div class="preview" style=${themeCss(style)} aria-hidden="true">
      <div class="p-header">${this._theme.name.trim() || this.t("theme_name")}<span class="p-badge">2</span></div>
      <div class="p-chat">
        <span class="p-sender">${this.t("theme_sample_sender")}</span>
        <div class="p-bubble">${this.t("theme_sample_in")}</div>
        <div class="p-bubble out">${this.t("theme_sample_out")}</div>
      </div>
      <div class="p-composer"><span>${this.t("message_placeholder")}</span><i></i></div>
    </div>`;
  }

  private _colorRow(field: ColorField, label: string): TemplateResult {
    const open = this._field === field;
    const color = this._color(field);
    const unset = field === "out2" && this._theme.style.out2 === null;
    return html`
      <button class="color-row" aria-expanded=${open} @click=${() => this._openField(field)}>
        <span>${label}</span>
        ${unset ? html`<small>${this.t("theme_out2_none")}</small>` : html`<i style="background:${color}"></i>`}
      </button>
      ${open ? this._picker(field, color, unset) : nothing}
    `;
  }

  private _picker(field: ColorField, color: string, unset: boolean): TemplateResult {
    const [h, s, l] = this._hsl;
    const sliders: { label: StringKey; max: number; track: string }[] = [
      { label: "theme_hue", max: 359, track: "red, yellow, lime, cyan, blue, magenta, red" },
      { label: "theme_saturation", max: 100, track: `${hslToHex([h, 0, l])}, ${hslToHex([h, 100, l])}` },
      { label: "theme_lightness", max: 100, track: `#000, ${hslToHex([h, s, 50])}, #fff` },
    ];
    return html`<div class="picker">
      ${field === "out2"
        ? html`<button
            class="chip ${unset ? "on" : ""}"
            @click=${() => {
              this._setStyle({ out2: null });
              this._hsl = hexToHsl(this._theme.style.out);
            }}
          >
            ${this.t("theme_out2_none")}
          </button>`
        : nothing}
      <div class="palette">
        ${PALETTE.map(
          (c) => html`<button
            class=${!unset && c === color ? "on" : ""}
            style="background:${c}"
            aria-label=${c}
            @click=${() => this._pick(field, c)}
          ></button>`,
        )}
      </div>
      ${sliders.map(
        (slider, index) => html`<label
          >${this.t(slider.label)}
          <input
            class="slider"
            type="range"
            min="0"
            max=${slider.max}
            style="background:linear-gradient(to right, ${slider.track})"
            .value=${String(this._hsl[index])}
            @input=${(ev: Event) => this._slide(field, index, ev)}
        /></label>`,
      )}
    </div>`;
  }

  static styles = css`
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
}

if (!customElements.get("family-chat-theme-editor")) {
  customElements.define("family-chat-theme-editor", FamilyChatThemeEditor);
}
