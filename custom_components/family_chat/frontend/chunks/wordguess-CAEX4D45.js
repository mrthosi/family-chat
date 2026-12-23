import { b as e, a as v } from "./panel-BJlsicXx.js";
import { B as h, b as f } from "./common-CBH9lI8t.js";
const l = class l extends h {
  constructor() {
    super(...arguments), this._guess = "";
  }
  _word(t) {
    const i = [[]];
    for (const r of t)
      r === " " ? i.push([]) : i[i.length - 1].push(r);
    return e`<div class="word">
      ${i.map(
      (r) => e`<span class="w">${r.map(
        (o) => e`<span class="tile ${o === "-" ? "sep" : ""}">${o ?? ""}</span>`
      )}</span>`
    )}
    </div>`;
  }
  _submitWord() {
    const t = this._guess.trim();
    t && (this._guess = "", this.move({ word: t }));
  }
  render() {
    const t = this.state, i = t.history, r = t.scores, o = t.guessed, n = t.pattern, m = t.order, d = t.lives - t.wrong, u = new Set(n?.filter((s) => !!s)), a = t.last;
    return e`<div class="panel">
      ${n && this.active ? e`<div class="muted small center">
              ${t.total > 1 ? this.t("word_of", { n: t.round + 1, total: t.total }) : ""}
            </div>
            ${t.hint ? e`<div class="center hint">${this.t("hint", { hint: t.hint })}</div>` : ""}
            ${t.word ? e`<div class="center muted">${this.t("your_word", { word: t.word })}</div>` : ""}
            ${this._word(n)}
            <div class="center lives" aria-label=${this.t("lives_left", { n: d })}>
              ${"❤️".repeat(Math.max(d, 0))}${"🖤".repeat(Math.min(t.wrong, t.lives))}
            </div>
            ${a ? e`<div class="center small ${a.hit ? "hit" : "miss"}">
                  ${a.letter ? this.t("last_letter", { name: this.seatName(a.seat), letter: a.letter }) : this.t("last_word", { name: this.seatName(a.seat), word: a.word })}
                  ${a.hit ? "✓" : "✗"}
                </div>` : ""}
            <div class="keys">
              ${[...t.alphabet].map((s) => {
      const p = o.includes(s);
      return e`<button
                  class="key ${p ? u.has(s) ? "hit" : "miss" : ""}"
                  ?disabled=${p || !this.myTurn}
                  @click=${() => this.move({ letter: s })}
                >
                  ${s}
                </button>`;
    })}
            </div>
            ${this.myTurn ? e`<form
                  class="solve"
                  @submit=${(s) => {
      s.preventDefault(), this._submitWord();
    }}
                >
                  <input
                    type="text"
                    maxlength="60"
                    autocomplete="off"
                    .value=${this._guess}
                    placeholder=${this.t("guess_word")}
                    @input=${(s) => this._guess = s.target.value}
                  />
                  <button class="btn primary" type="submit">${this.t("guess")}</button>
                </form>` : ""}` : ""}
      ${i.length ? e`<div class="done">
            ${i.map(
      (s) => e`<div class="card row">
                <b>${s.word}</b>
                <span class="muted">
                  ${s.solved_by === null ? this.t("not_solved") : this.t("solved_by", { name: this.seatName(s.solved_by) })}
                </span>
              </div>`
    )}
          </div>` : ""}
      ${!this.active && n && t.word ? e`<div class="card row"><b>${t.word}</b></div>` : ""}
      ${this.scoreboard(r, t.left, m)}
    </div>`;
  }
};
l.properties = { ...h.properties, _guess: { state: !0 } }, l.styles = [
  f,
  v`
      .small {
        font-size: 13px;
      }
      .center {
        text-align: center;
      }
      .hint {
        margin: 4px 0;
      }
      .word {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px 14px;
        margin: 14px 0 10px;
      }
      .w {
        display: flex;
        gap: 4px;
      }
      .tile {
        width: clamp(20px, 7vw, 32px);
        height: clamp(28px, 9vw, 40px);
        border-bottom: 3px solid var(--fc-text);
        display: flex;
        align-items: flex-end;
        justify-content: center;
        font-size: clamp(16px, 5.5vw, 24px);
        font-weight: 700;
      }
      .tile.sep {
        border-bottom-color: transparent;
      }
      .lives {
        font-size: 16px;
        letter-spacing: 1px;
        margin-bottom: 6px;
        overflow-wrap: anywhere;
      }
      .hit {
        color: var(--fc-accent);
      }
      .miss {
        color: var(--fc-muted);
      }
      .keys {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(36px, 1fr));
        gap: 5px;
        margin: 12px 0;
      }
      .key {
        height: 40px;
        border-radius: 8px;
        background: var(--fc-surface);
        font-weight: 600;
        font-size: 16px;
      }
      .key[disabled] {
        cursor: default;
        opacity: 0.85;
      }
      .key:not([disabled]):active {
        transform: scale(0.94);
      }
      .key.hit {
        background: var(--fc-accent);
        color: var(--fc-accent-fg);
      }
      .key.miss {
        opacity: 0.35;
      }
      .key:disabled:not(.hit):not(.miss) {
        opacity: 0.6;
      }
      .solve {
        display: flex;
        gap: 8px;
      }
      .solve .btn {
        flex: none;
      }
      .row {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
    `
];
let c = l;
customElements.define("family-chat-board-wordguess", c);
