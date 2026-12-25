import { b as i, A as l, a as $ } from "./panel-DiHTLRw-.js";
import { c as _, a as d, b as r, s as v, S as b } from "./cards-Ci8XHqss.js";
import { c as g } from "./card-styles-M5ptwwJk.js";
import { B as p, b as f } from "./common-C2h4TzR8.js";
const c = class c extends p {
  constructor() {
    super(...arguments), this._call = !1, this._over = null;
  }
  willUpdate(t) {
    t.has("state") && ((!this.myTurn || this.state?.hand?.length !== 2) && (this._call = !1), (!this.myTurn || !this.state?.playable?.includes(this._over)) && (this._over = null));
  }
  _play(t, a) {
    if (t[1] === "O" && !a) {
      this._over = t;
      return;
    }
    this._over = null, this.move({ card: t, call: this._call, ...a ? { suit: a } : {} });
  }
  _logLine(t) {
    const a = this.seatName(t.seat), e = t.card ? _(t.card, this.t) : "", n = t.suit ? this.t(`suit_${t.suit}`) : "";
    return i`<div>${this.t(`makao_log_${t.kind}`, { name: a, card: e, suit: n, n: t.n ?? 0 })}</div>`;
  }
  render() {
    const t = this.state, a = t.hand, e = t.playable, n = this.myTurn, u = t.top[1] === "O", m = this.active ? t.order[t.turn] : -1;
    return i`<div class="panel">
      <div class="seats">
        ${t.order.map(
      (s) => i`<div class="seat ${s === m ? "on" : ""} ${t.left.includes(s) ? "gone" : ""}">
            <span class="name">${this.seatName(s)}</span>
            <span class="mini">${d()}</span>
            <b title=${this.t("cards_n", { n: t.counts[s] })}>${t.counts[s]}</b>
          </div>`
    )}
      </div>
      <div class="table">
        <div class="stack">${d()}${this.t("talon", { n: t.talon })}</div>
        <div class="stack">${r(t.top, this.t)}</div>
      </div>
      ${u && this.active ? i`<div class="row asked">${this.t("makao_asked")} ${v(t.suit, 28)} <b>${this.t(`suit_${t.suit}`)}</b></div>` : l}
      <div class="log">${t.log.slice(-3).map((s) => this._logLine(s))}</div>
      ${this._over ? i`<div class="card pick">
            <div class="note">${this.t("makao_pick_suit")}</div>
            <div class="row">
              ${b.map(
      (s) => i`<button class="btn suit-btn" @click=${() => this._play(this._over, s)}>
                  ${v(s, 32)}<span>${this.t(`suit_${s}`)}</span>
                </button>`
    )}
            </div>
            <div class="row"><button class="btn" @click=${() => this._over = null}>${this.t("cancel")}</button></div>
          </div>` : l}
      ${n && !this._over ? i`<div class="note">
              ${t.ace ? this.t("makao_hint_ace") : t.penalty ? this.t("makao_hint_seven", { n: t.penalty }) : l}
            </div>
            <div class="row">
              ${a.length === 2 && e.length ? i`<button
                    class="btn call ${this._call ? "primary" : ""}"
                    aria-pressed=${this._call ? "true" : "false"}
                    @click=${() => this._call = !this._call}
                  >
                    📣 ${this.t("makao_call")}${this._call ? " ✓" : ""}
                  </button>` : l}
              <button class="btn ${e.length ? "" : "primary"}" @click=${() => this.move({ draw: !0 })}>
                ${t.ace ? this.t("makao_miss") : this.t("makao_draw", { n: t.penalty || 1 })}
              </button>
            </div>
            ${a.length === 2 && e.length && !this._call ? i`<div class="note">${this.t("makao_call_hint")}</div>` : l}` : l}
      ${this.seat === null ? l : i`<div class="hand ${a.length > 8 ? "many" : ""}">
            ${a.map((s) => {
      const h = n && e.includes(s);
      return i`<button class="${h ? "can" : n ? "no" : ""}" ?disabled=${!h} @click=${() => this._play(s)}>
                ${r(s, this.t)}
              </button>`;
    })}
          </div>`}
    </div>`;
  }
};
c.properties = { ...p.properties, _call: { state: !0 }, _over: { state: !0 } }, c.styles = [
  f,
  g,
  $`
      .log {
        min-height: 54px;
        text-align: center;
        font-size: 13px;
        line-height: 18px;
        color: var(--fc-muted);
      }
      .log div:last-child {
        color: var(--fc-text);
      }
      .asked {
        font-size: 16px;
      }
      .suit-btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        min-width: 70px;
        padding: 10px 8px;
        border-radius: 14px;
        background: var(--fc-bg);
        font-size: 13px;
      }
      .call {
        border: 2px solid var(--fc-accent);
      }
    `
];
let o = c;
customElements.define("family-chat-board-makao", o);
