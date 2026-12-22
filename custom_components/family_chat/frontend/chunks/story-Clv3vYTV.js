import { A as n, b as i, a as y } from "./panel-Dxr-6TPL.js";
import { B as u, b } from "./common-Bo5YwzAi.js";
function _(v, t) {
  const s = (e) => e.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  return s(v).includes(s(t));
}
const a = class a extends u {
  constructor() {
    super(...arguments), this._text = "", this._copied = !1;
  }
  _send() {
    const t = this._text.trim();
    t && (this._text = "", this.move({ text: t }));
  }
  _storyText() {
    const t = this.state, s = t.lines;
    return [t.opening, ...s.map((e) => e.text ?? "")].join(" ");
  }
  async _copy() {
    try {
      await navigator.clipboard.writeText(this._storyText()), this._copied = !0, setTimeout(() => this._copied = !1, 2e3);
    } catch {
    }
  }
  _genre() {
    const t = this.state.genre;
    return !t || t === "any" ? n : i`<span class="genre">${this.t(`genre_${t}`)}</span>`;
  }
  /** The whole story; while voting the lines are buttons. */
  _story(t) {
    const s = this.state, e = s.lines, o = s.votes ?? {}, g = this.seat === null ? void 0 : o[String(this.seat)], f = t && this.myTurn, c = /* @__PURE__ */ new Map();
    if (s.result) for (const r of Object.values(o)) c.set(r, (c.get(r) ?? 0) + 1);
    return i`<div class="card story">
      <h3>${this.t("story_title")} ${this._genre()}</h3>
      <p class="opening">${s.opening}</p>
      ${e.map((r, d) => {
      const m = r.seat === this.seat, x = r.word ? i`<span class="word ${_(r.text ?? "", r.word) ? "used" : ""}">🔑 ${r.word}</span>` : n, p = c.get(d), h = i`<span class="author">${this.seatName(r.seat)}</span>${x}${p ? i`<span class="count">⭐ ${this.t("story_votes", { n: p })}</span>` : n}`;
      return t ? i`<button
              class="line vote ${g === d ? "picked" : ""}"
              ?disabled=${!f || m}
              @click=${() => this.move({ vote: d })}
            >
              ${r.text} ${h}
            </button>` : i`<p class="line">${r.text} ${h}</p>`;
    })}
    </div>`;
  }
  _voting() {
    const t = this.state, s = this.players.map((e, o) => o).filter((e) => !t.left.includes(e) && t.votes?.[String(e)] === void 0 && e !== this.seat);
    return i`<div class="panel">
      <div class="center note-strong">
        ${this.myTurn ? this.t("story_vote") : this.t("story_voted", { names: s.map((e) => this.seatName(e)).join(", ") })}
      </div>
      ${this._story(!0)}
    </div>`;
  }
  _finished() {
    const t = this.state, s = Object.keys(t.votes ?? {}).length > 0;
    return i`<div class="panel">
      ${this._story(!1)}
      <div class="buttons center">
        <button class="btn" @click=${() => this._copy()}>
          ${this._copied ? this.t("story_copied") : this.t("story_copy")}
        </button>
      </div>
      ${s && t.scores ? this.scoreboard(t.scores, t.left) : n}
    </div>`;
  }
  render() {
    const t = this.state;
    if (t.result) return this._finished();
    if (t.phase === "vote") return this._voting();
    const s = t.upcoming ?? [];
    return i`<div class="panel">
      <div class="center muted small">${this._genre()} ${this.t("story_written", { n: t.count, total: t.total })}</div>
      ${this.active && this.myTurn ? i`<div class="card">
              <div class="muted small">${this.t(t.first ? "story_first" : "story_continue")}</div>
              <p class="previous">${t.previous}</p>
            </div>
            ${t.word ? i`<div class="card secret">
                  <b>🔑 ${this.t("story_word", { word: t.word })}</b>
                  <div class="muted small">${this.t("story_word_hint")}</div>
                </div>` : n}
            <form class="compose" @submit=${(e) => e.preventDefault()}>
              <textarea
                rows="3"
                maxlength="300"
                .value=${this._text}
                placeholder=${this.t("story_placeholder")}
                @input=${(e) => this._text = e.target.value}
                @keydown=${(e) => {
      e.key === "Enter" && !e.shiftKey && (e.preventDefault(), this._send());
    }}
              ></textarea>
              <div class="buttons">
                <span class="muted small count-chars">${this._text.length} / 300</span>
                <button class="btn primary" type="button" ?disabled=${!this._text.trim()} @click=${() => this._send()}>
                  ${this.t("story_send")}
                </button>
              </div>
            </form>` : this.active ? i`<div class="card center waiting">
              <div class="pen">✍️</div>
              <div>${this.t("story_waiting", { name: this.seatName(t.writer) })}</div>
              ${s.length ? i`<div class="muted small">
                    ${this.t("story_next", { names: s.map((e) => this.seatName(e)).join(", ") })}
                  </div>` : n}
            </div>` : n}
    </div>`;
  }
};
a.properties = { ...u.properties, _text: { state: !0 }, _copied: { state: !0 } }, a.styles = [
  b,
  y`
      .small {
        font-size: 13px;
      }
      .center {
        text-align: center;
      }
      .note-strong {
        font-weight: 600;
        margin: 4px 0 8px;
      }
      .genre {
        display: inline-block;
        font-size: 12px;
        font-weight: 600;
        padding: 1px 8px;
        border-radius: 10px;
        background: var(--fc-accent);
        color: var(--fc-accent-fg);
        vertical-align: middle;
      }
      .previous {
        font-size: 18px;
        font-style: italic;
        margin: 8px 0 2px;
        overflow-wrap: anywhere;
      }
      .secret {
        border: 2px dashed var(--fc-accent);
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
      .count-chars {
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
      .line.vote {
        display: block;
        width: 100%;
        text-align: left;
        line-height: 1.5;
        padding: 8px 10px;
        margin: 0 0 8px;
        border-radius: 10px;
        border: 2px solid var(--fc-divider);
        background: var(--fc-bg);
        overflow-wrap: anywhere;
      }
      .line.vote[disabled] {
        opacity: 0.75;
        cursor: default;
      }
      .line.vote.picked {
        border-color: var(--fc-accent);
        opacity: 1;
      }
      .author,
      .word,
      .count {
        display: inline-block;
        font-size: 11px;
        color: var(--fc-muted);
        padding: 0 6px;
        border-radius: 8px;
        background: var(--fc-bg);
        margin-left: 4px;
        white-space: nowrap;
      }
      .line.vote .author,
      .line.vote .word {
        background: var(--fc-surface);
      }
      .word.used {
        color: var(--fc-accent);
        font-weight: 600;
      }
      .count {
        color: #b7791f;
        font-weight: 600;
      }
    `
];
let l = a;
customElements.define("family-chat-board-story", l);
