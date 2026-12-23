import { A as i, b as e, a as d } from "./panel-Cipa_SgM.js";
import { B as l, b as p } from "./common-CWCT6z1k.js";
const m = ["yes", "no", "maybe", "correct"], u = ["correct", "wrong"], r = class r extends l {
  constructor() {
    super(...arguments), this._text = "";
  }
  _send(t) {
    const n = this._text.trim();
    n && (this._text = "", this.move({ [t]: n }));
  }
  _entry(t) {
    return e`<li class=${t.answer ?? ""}>
      <div class="who">
        ${this.seatName(t.seat)}${t.kind === "guess" ? e` <span class="tag">${this.t("guess_tag")}</span>` : ""}
      </div>
      <div class="q">${t.text}</div>
      ${t.answer ? e`<span class="a">${this.t(`ans_${t.answer}`)}</span>` : i}
    </li>`;
  }
  render() {
    const t = this.state, n = t.log, a = t.pending, c = this.seat === 0;
    return e`<div class="panel">
      ${t.secret ? e`<div class="card center secret">
            ${this.active && c ? this.t("your_secret", { secret: t.secret }) : this.t("secret_was", { secret: t.secret })}
          </div>` : i}
      ${t.hint ? e`<div class="center">${this.t("hint", { hint: t.hint })}</div>` : i}
      <div class="center muted small">${this.t("questions_left", { n: t.asked, limit: t.limit })}</div>
      ${this.active && a ? c ? e`<div class="card ask">
              <div class="muted small">
                ${this.t(a.kind === "guess" ? "answer_guess" : "answer_it", { name: this.seatName(a.seat) })}
              </div>
              <div class="q big">${a.text}</div>
              <div class="buttons">
                ${(a.kind === "guess" ? u : m).map(
      (s) => e`<button
                    class="btn ${s === "correct" ? "primary" : ""}"
                    @click=${() => this.move({ answer: s })}
                  >
                    ${this.t(`ans_${s}`)}
                  </button>`
    )}
              </div>
            </div>` : e`<div class="card ask">
              <div class="muted small">${this.seatName(a.seat)}</div>
              <div class="q big">${a.text}</div>
              <div class="muted small">${this.t("waiting_host", { name: this.seatName(0) })}</div>
            </div>` : i}
      ${this.active && this.myTurn && !c ? e`<form class="compose" @submit=${(s) => s.preventDefault()}>
            <input
              type="text"
              maxlength="200"
              autocomplete="off"
              .value=${this._text}
              placeholder=${this.t("ask_placeholder")}
              @input=${(s) => this._text = s.target.value}
              @keydown=${(s) => s.key === "Enter" && this._send("ask")}
            />
            <div class="buttons">
              <button class="btn" type="button" @click=${() => this._send("guess")}>${this.t("make_guess")}</button>
              <button class="btn primary" type="button" @click=${() => this._send("ask")}>${this.t("ask")}</button>
            </div>
          </form>` : i}
      <ol class="log">
        ${[...n].reverse().map((s) => this._entry(s))}
      </ol>
    </div>`;
  }
};
r.properties = { ...l.properties, _text: { state: !0 } }, r.styles = [
  p,
  d`
      .small {
        font-size: 13px;
      }
      .center {
        text-align: center;
      }
      .secret {
        font-weight: 600;
        overflow-wrap: anywhere;
      }
      .q {
        overflow-wrap: anywhere;
      }
      .q.big {
        font-size: 18px;
        font-weight: 600;
        margin: 6px 0 10px;
      }
      .buttons {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 8px;
      }
      .ask .buttons .btn {
        background: var(--fc-bg);
      }
      .ask .buttons .btn.primary {
        background: var(--fc-accent);
      }
      .compose {
        margin: 12px 0;
      }
      .log {
        list-style: none;
        padding: 0;
        margin: 12px 0 0;
      }
      .log li {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 2px 10px;
        padding: 8px 4px;
        border-bottom: 1px solid var(--fc-divider);
      }
      .who {
        grid-column: 1 / -1;
        font-size: 12px;
        color: var(--fc-muted);
      }
      .tag {
        font-size: 11px;
        padding: 0 6px;
        border-radius: 8px;
        background: var(--fc-surface);
      }
      .a {
        font-weight: 600;
        align-self: center;
      }
      .yes .a,
      .correct .a {
        color: var(--fc-accent);
      }
      .no .a,
      .wrong .a {
        color: var(--fc-danger, #e5484d);
      }
      .maybe .a {
        color: var(--fc-muted);
      }
    `
];
let o = r;
customElements.define("family-chat-board-whoami", o);
