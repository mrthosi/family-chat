import { b as e, A as l, a as o } from "./panel-DmyqXyIx.js";
import { B as d, b as p } from "./common-BSh3k00q.js";
const n = class n extends d {
  constructor() {
    super(...arguments), this._text = "", this._target = null, this._guessing = !1;
  }
  _send(t) {
    this.move(t), this._text = "", this._target = null, this._guessing = !1;
  }
  _active() {
    const t = this.state.left;
    return this.players.map((s, a) => a).filter((s) => !t.includes(s));
  }
  _compose(t, s, a = !0) {
    const r = () => {
      a && this._text.trim() && s(this._text.trim());
    };
    return e`<form class="compose" @submit=${(i) => i.preventDefault()}>
      <textarea
        rows="2"
        maxlength="200"
        .value=${this._text}
        placeholder=${t}
        @input=${(i) => this._text = i.target.value}
        @keydown=${(i) => {
      i.key === "Enter" && !i.shiftKey && (i.preventDefault(), r());
    }}
      ></textarea>
      <div class="buttons">
        <button class="btn primary" type="button" ?disabled=${!a || !this._text.trim()} @click=${r}>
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
    const s = this.state.places, a = this.state.place;
    return e`<details class="places" ?open=${t}>
      <summary class="muted small">${t ? this.t("spy_guess_pick") : this.t("spy_places")}</summary>
      <div class="place-grid">
        ${s.map(
      (r, i) => e`<button
              class="place ${a === i || this.state.guess === i ? "picked" : ""}"
              ?disabled=${!t}
              @click=${() => this._send({ guess: i })}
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
      (s) => e`<div class="qa">
            <div>
              <b>${this.seatName(s.from)} → ${this.seatName(s.to)}:</b>
              ${s.question}
            </div>
            <div class="answer">↳ ${s.answer}</div>
          </div>`
    )}
    </div>` : e``;
  }
  _vote() {
    const t = this.state.votes, s = this.seat === null ? void 0 : t[String(this.seat)];
    if (this.seat === null || s !== void 0) {
      const a = this._active().filter((r) => t[String(r)] === void 0).map((r) => this.seatName(r)).join(", ");
      return e`<div class="card center muted">${this.t("spy_voted", { names: a })}</div>`;
    }
    return e`<div class="card">
      <b>${this.t("spy_vote")}</b>
      <div class="people">
        ${this._active().filter((a) => a !== this.seat).map(
      (a) => e`<button class="btn" @click=${() => this._send({ vote: a })}>${this.seatName(a)}</button>`
    )}
      </div>
    </div>`;
  }
  _play() {
    const t = this.state.phase, s = this.state.pending, a = this.seat !== null && this.state.place === null;
    if (t === "vote") return this._vote();
    if (t === "guess") {
      const i = this.state.spy;
      return e`<div class="card center">${this.t("spy_caught", { name: this.seatName(i) })}</div>
        ${this.myTurn ? this._places(!0) : l}`;
    }
    if (t === "answer" && s)
      return this.myTurn ? e`<div class="card">
            <div class="muted small">${this.t("spy_answer_to", { name: this.seatName(s.from) })}</div>
            <div class="question">${s.text}</div>
          </div>
          ${this._compose(this.t("spy_answer_placeholder"), (i) => this._send({ answer: i }))}` : e`<div class="card">
        <div>
          <b>${this.seatName(s.from)} → ${this.seatName(s.to)}:</b>
          ${s.text}
        </div>
        <div class="muted small">${this.t("spy_answering", { name: this.seatName(s.to) })}</div>
      </div>`;
    const r = this.state.asker;
    return this.myTurn ? this._guessing ? e`${this._places(!0)}
        <div class="buttons center">
          <button class="btn" @click=${() => this._guessing = !1}>${this.t("spy_guess_cancel")}</button>
        </div>` : e`<div class="card">
        <b>${this.t("spy_ask_to")}</b>
        <div class="people">
          ${this._active().filter((i) => i !== this.seat).map(
      (i) => e`<button
                  class="btn ${this._target === i ? "primary" : ""}"
                  @click=${() => this._target = i}
                >
                  ${this.seatName(i)}
                </button>`
    )}
        </div>
      </div>
      ${this._compose(
      this.t("spy_ask_placeholder"),
      (i) => this._send({ to: this._target, ask: i }),
      this._target !== null
    )}
      ${a ? e`<div class="buttons center">
            <button class="btn" @click=${() => this._guessing = !0}>🎯 ${this.t("spy_guess_now")}</button>
          </div>` : l}` : e`<div class="card center muted">${this.t("spy_asking", { name: this.seatName(r) })}</div>`;
  }
  _over() {
    const t = this.state.places, s = this.state.guess;
    return e`<div class="card center">
        <div>
          <b>${this.t("spy_was", { name: this.seatName(this.state.spy) })}</b>
        </div>
        <div>${this.t("spy_place_was", { place: t[this.state.place] })}</div>
        ${s !== null ? e`<div class="muted">${this.t("spy_guessed_place", { place: t[s] })}</div>` : l}
      </div>
      ${this._log()}`;
  }
  render() {
    if (!this.active) return e`<div class="panel">${this._over()}</div>`;
    const t = this.state.phase;
    return e`<div class="panel">
      ${this._role()}
      <div class="center muted small">${this.t("spy_asked", { n: this.state.asked, total: this.state.limit })}</div>
      ${this._play()} ${this._log()} ${t !== "guess" && !this._guessing ? this._places(!1) : l}
    </div>`;
  }
};
n.properties = {
  ...d.properties,
  _text: { state: !0 },
  _target: { state: !0 },
  _guessing: { state: !0 }
}, n.styles = [
  p,
  o`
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
let c = n;
customElements.define("family-chat-board-spy", c);
