import { b as e, A as n, a as p } from "./panel-B7uEjMXo.js";
import { B as o, b as d } from "./common-C--pt_1k.js";
const l = class l extends o {
  constructor() {
    super(...arguments), this._text = "", this._target = null, this._guessing = !1;
  }
  _send(t) {
    this.move(t), this._text = "", this._target = null, this._guessing = !1;
  }
  _active() {
    const t = this.state.left;
    return this.players.map((a, i) => i).filter((a) => !t.includes(a));
  }
  _compose(t, a, i = !0) {
    const r = () => {
      i && this._text.trim() && a(this._text.trim());
    };
    return e`<form class="compose" @submit=${(s) => s.preventDefault()}>
      <textarea
        rows="2"
        maxlength="200"
        .value=${this._text}
        placeholder=${t}
        @input=${(s) => this._text = s.target.value}
        @keydown=${(s) => {
      s.key === "Enter" && !s.shiftKey && (s.preventDefault(), r());
    }}
      ></textarea>
      <div class="buttons">
        <button class="btn primary" type="button" ?disabled=${!i || !this._text.trim()} @click=${r}>
          ${this.t("spy_send")}
        </button>
      </div>
    </form>`;
  }
  _role() {
    const t = this.state.places;
    return this.seat === null ? e`` : this.state.place === null ? e`<div class="card role spy">
        <b>${this.t("spy_you_are")}</b>
        <div class="muted small">${this.t("spy_you_are_hint")}</div>
      </div>` : e`<div class="card role">
      <b>📍 ${this.t("spy_place", { place: t[this.state.place] })}</b>
      <div class="muted small">${this.t("spy_place_hint")}</div>
    </div>`;
  }
  _places(t) {
    const a = this.state.places, i = this.state.place;
    return e`<details class="places" ?open=${t}>
      <summary class="muted small">${t ? this.t("spy_guess_pick") : this.t("spy_places")}</summary>
      <div class="place-grid">
        ${a.map(
      (r, s) => e`<button
              class="place ${i === s || this.state.guess === s ? "picked" : ""}"
              ?disabled=${!t}
              @click=${() => this._send({ guess: s })}
            >
              ${r}
            </button>`
    )}
      </div>
    </details>`;
  }
  _log() {
    const t = this.state.log;
    return t.length ? e`<div class="log">
      ${t.map(
      (a) => e`<div class="qa">
            <div>
              <b>${this.seatName(a.from)} → ${this.seatName(a.to)}:</b>
              ${a.question}
            </div>
            <div class="answer">↳ ${a.answer}</div>
          </div>`
    )}
    </div>` : e``;
  }
  _vote() {
    const t = this.state.votes, a = this.seat === null ? void 0 : t[String(this.seat)];
    if (this.seat === null || a !== void 0) {
      const i = this._active().filter((r) => t[String(r)] === void 0).map((r) => this.seatName(r)).join(", ");
      return e`<div class="card center muted">${this.t("spy_voted", { names: i })}</div>`;
    }
    return e`<div class="card">
      <b>${this.t("spy_vote")}</b>
      <div class="people">
        ${this._active().filter((i) => i !== this.seat).map(
      (i) => e`<button class="btn" @click=${() => this._send({ vote: i })}>${this.seatName(i)}</button>`
    )}
      </div>
    </div>`;
  }
  _play() {
    const t = this.state.phase, a = this.state.pending, i = this.seat !== null && this.state.place === null;
    if (t === "vote") return this._vote();
    if (t === "guess") {
      const s = this.state.spy;
      return e`<div class="card center">${this.t("spy_caught", { name: this.seatName(s) })}</div>
        ${this.myTurn ? this._places(!0) : n}`;
    }
    if (t === "answer" && a)
      return this.myTurn ? e`<div class="card">
            <div class="muted small">${this.t("spy_answer_to", { name: this.seatName(a.from) })}</div>
            <div class="question">${a.text}</div>
          </div>
          ${this._compose(this.t("spy_answer_placeholder"), (s) => this._send({ answer: s }))}` : e`<div class="card">
        <div>
          <b>${this.seatName(a.from)} → ${this.seatName(a.to)}:</b>
          ${a.text}
        </div>
        <div class="muted small">${this.t("spy_answering", { name: this.seatName(a.to) })}</div>
      </div>`;
    const r = this.state.asker;
    return this.myTurn ? this._guessing ? e`${this._places(!0)}
        <div class="buttons center">
          <button class="btn" @click=${() => this._guessing = !1}>${this.t("spy_guess_cancel")}</button>
        </div>` : e`<div class="card">
        <b>${this.t("spy_ask_to")}</b>
        <div class="people">
          ${this._active().filter((s) => s !== this.seat).map(
      (s) => e`<button
                  class="btn ${this._target === s ? "primary" : ""}"
                  @click=${() => this._target = s}
                >
                  ${this.seatName(s)}
                </button>`
    )}
        </div>
      </div>
      ${this._compose(
      this.t("spy_ask_placeholder"),
      (s) => this._send({ to: this._target, ask: s }),
      this._target !== null
    )}
      ${i ? e`<div class="buttons center">
            <button class="btn" @click=${() => this._guessing = !0}>🎯 ${this.t("spy_guess_now")}</button>
          </div>` : n}` : e`<div class="card center muted">${this.t("spy_asking", { name: this.seatName(r) })}</div>`;
  }
  /** Who voted for whom; shown once the game is over. */
  _votes() {
    const t = this.state.votes;
    if (!Object.keys(t).length) return e``;
    const a = this.state.spy, i = this.players.map((r, s) => s).filter((r) => t[String(r)] !== void 0 || !this.state.left.includes(r));
    return e`<div class="card votes">
      <b>${this.t("spy_votes")}</b>
      ${i.map((r) => {
      const s = t[String(r)];
      return e`<div class="vote">
          <span>${this.seatName(r)}</span>
          <span class="muted">→</span>
          ${s === void 0 ? e`<span class="muted">${this.t("spy_no_vote")}</span>` : e`<span>${this.seatName(s)}${s === a ? " 🕵️" : ""}</span>`}
        </div>`;
    })}
    </div>`;
  }
  _over() {
    const t = this.state.places, a = this.state.guess;
    return e`<div class="card center">
        <div>
          <b>${this.t("spy_was", { name: this.seatName(this.state.spy) })}</b>
        </div>
        <div>${this.t("spy_place_was", { place: t[this.state.place] })}</div>
        ${a !== null ? e`<div class="muted">${this.t("spy_guessed_place", { place: t[a] })}</div>` : n}
      </div>
      ${this._votes()} ${this._log()}`;
  }
  render() {
    if (!this.active) return e`<div class="panel">${this._over()}</div>`;
    const t = this.state.phase;
    return e`<div class="panel">
      ${this._role()}
      <div class="center muted small">${this.t("spy_asked", { n: this.state.asked, total: this.state.limit })}</div>
      ${this._play()} ${this._log()} ${t !== "guess" && !this._guessing ? this._places(!1) : n}
    </div>`;
  }
};
l.properties = {
  ...o.properties,
  _text: { state: !0 },
  _target: { state: !0 },
  _guessing: { state: !0 }
}, l.styles = [
  d,
  p`
      .small {
        font-size: 13px;
      }
      .center {
        text-align: center;
      }
      .role {
        text-align: center;
        border: 2px dashed var(--fc-accent);
        margin-bottom: 8px;
      }
      .role.spy {
        border-color: var(--fc-danger, #e5484d);
      }
      .question {
        font-size: 17px;
        font-weight: 600;
        margin-top: 4px;
        overflow-wrap: anywhere;
      }
      .people {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }
      .compose {
        margin: 10px 0;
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
        justify-content: flex-end;
        gap: 8px;
        margin-top: 8px;
      }
      .buttons.center {
        justify-content: center;
      }
      .log {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 12px 0;
      }
      .qa {
        background: var(--fc-surface);
        border-radius: 10px;
        padding: 8px 12px;
        overflow-wrap: anywhere;
      }
      .qa .answer {
        color: var(--fc-muted);
      }
      .votes {
        margin-top: 8px;
      }
      .vote {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
        gap: 10px;
        margin-top: 6px;
        overflow-wrap: anywhere;
      }
      .vote span:first-child {
        text-align: right;
      }
      .places {
        margin-top: 12px;
      }
      .places summary {
        cursor: pointer;
        margin-bottom: 8px;
      }
      .place-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
        gap: 6px;
      }
      .place {
        padding: 8px;
        border-radius: 10px;
        background: var(--fc-surface);
        border: 2px solid transparent;
        font-size: 14px;
      }
      .place[disabled] {
        cursor: default;
      }
      .place.picked {
        border-color: var(--fc-accent);
      }
    `
];
let c = l;
customElements.define("family-chat-board-spy", c);
