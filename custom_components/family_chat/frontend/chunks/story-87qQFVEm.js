import { b as e, A as r, a as c } from "./panel-DwR5AYvp.js";
import { B as o, b as p } from "./common-BHViNau-.js";
const a = class a extends o {
  constructor() {
    super(...arguments), this._text = "", this._copied = !1;
  }
  _send() {
    const t = this._text.trim();
    t && (this._text = "", this.move({ text: t }));
  }
  _storyText() {
    const t = this.state, i = t.lines;
    return [t.opening, ...i.map((s) => s.text ?? "")].join(" ");
  }
  async _copy() {
    try {
      await navigator.clipboard.writeText(this._storyText()), this._copied = !0, setTimeout(() => this._copied = !1, 2e3);
    } catch {
    }
  }
  _finished() {
    const t = this.state, i = t.lines;
    return e`<div class="card story">
        <h3>${this.t("story_title")}</h3>
        <p class="opening">${t.opening}</p>
        ${i.map(
      (s) => e`<p class="line">
            ${s.text}
            <span class="author">${this.seatName(s.seat)}</span>
          </p>`
    )}
      </div>
      <div class="buttons center">
        <button class="btn" @click=${() => this._copy()}>
          ${this._copied ? this.t("story_copied") : this.t("story_copy")}
        </button>
      </div>`;
  }
  render() {
    const t = this.state;
    if (t.result) return e`<div class="panel">${this._finished()}</div>`;
    const i = t.upcoming ?? [];
    return e`<div class="panel">
      <div class="center muted small">${this.t("story_written", { n: t.count, total: t.total })}</div>
      ${this.active && this.myTurn ? e`<div class="card">
              <div class="muted small">${this.t(t.first ? "story_first" : "story_continue")}</div>
              <p class="previous">${t.previous}</p>
            </div>
            <form class="compose" @submit=${(s) => s.preventDefault()}>
              <textarea
                rows="3"
                maxlength="300"
                .value=${this._text}
                placeholder=${this.t("story_placeholder")}
                @input=${(s) => this._text = s.target.value}
                @keydown=${(s) => {
      s.key === "Enter" && !s.shiftKey && (s.preventDefault(), this._send());
    }}
              ></textarea>
              <div class="buttons">
                <span class="muted small count">${this._text.length} / 300</span>
                <button class="btn primary" type="button" ?disabled=${!this._text.trim()} @click=${() => this._send()}>
                  ${this.t("story_send")}
                </button>
              </div>
            </form>` : this.active ? e`<div class="card center waiting">
              <div class="pen">✍️</div>
              <div>${this.t("story_waiting", { name: this.seatName(t.writer) })}</div>
              ${i.length ? e`<div class="muted small">
                    ${this.t("story_next", { names: i.map((s) => this.seatName(s)).join(", ") })}
                  </div>` : r}
            </div>` : r}
    </div>`;
  }
};
a.properties = { ...o.properties, _text: { state: !0 }, _copied: { state: !0 } }, a.styles = [
  p,
  c`
      .small {
        font-size: 13px;
      }
      .center {
        text-align: center;
      }
      .previous {
        font-size: 18px;
        font-style: italic;
        margin: 8px 0 2px;
        overflow-wrap: anywhere;
      }
      .compose {
        margin: 12px 0;
      }
      textarea {
        width: 100%;
        padding: 10px 12px;
        font: inherit;
        border-radius: 10px;
        border: 1px solid var(--fc-divider);
        background: var(--fc-surface);
        color: var(--fc-text);
        resize: vertical;
      }
      .buttons {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 8px;
      }
      .buttons.center {
        justify-content: center;
      }
      .count {
        margin-right: auto;
      }
      .waiting {
        padding: 18px 14px;
      }
      .pen {
        font-size: 28px;
        margin-bottom: 6px;
      }
      .story h3 {
        margin: 2px 0 10px;
        text-align: center;
      }
      .story p {
        margin: 0 0 10px;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }
      .opening {
        font-style: italic;
        color: var(--fc-muted);
      }
      .author {
        display: inline-block;
        font-size: 11px;
        color: var(--fc-muted);
        padding: 0 6px;
        border-radius: 8px;
        background: var(--fc-bg);
        margin-left: 4px;
        white-space: nowrap;
      }
    `
];
let n = a;
customElements.define("family-chat-board-story", n);
