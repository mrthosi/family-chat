import { b as a, A as i, a as r } from "./panel-C8CUrUZL.js";
import { b as l, a as v, d as $ } from "./cards-Dr_S6lPK.js";
import { B as b, b as m } from "./common-CFi1qDP_.js";
const _ = [5, 10, 20, 50], o = class o extends b {
  _cards(s) {
    return a`<div class="cards">${s.map((t) => a`<div>${l(t, this.t)}</div>`)}</div>`;
  }
  _points(s, t) {
    if (t) return this.t("h21_aces");
    const n = this.t("h21_points", { n: s.points });
    return s.points > 21 ? `${n} · ${this.t("h21_bust")}` : n;
  }
  /** The settled round: the bank's cards and what everyone won or lost. */
  _last() {
    const s = this.state.last;
    return s ? a`<div class="card last">
      <div class="title">${this.t("h21_result", { n: s.round })}</div>
      <div class="line bank">
        <div class="who">
          <b>🏦 ${this.t("h21_bank")}</b>
          <span class="muted">${s.bank.length ? this._points(s, s.aces) : this.t("h21_bank_idle")}</span>
        </div>
        ${this._cards(s.bank)}
      </div>
      ${s.results.map(
      (t) => a`<div class="line">
          <div class="who">
            <b class="name">${this.seatName(t.seat)}</b>
            <span class="muted">${this._points(t, t.phase === "aces")}</span>
          </div>
          ${this._cards(t.hand)}
          <b class="change ${t.change > 0 ? "won" : "lost"}">${t.change > 0 ? "+" : "−"}${Math.abs(t.change)}</b>
        </div>`
    )}
    </div>` : i;
  }
  _bet() {
    const s = this.state.chips[this.seat];
    return a`<div class="note">${this.t("h21_bet")}</div>
      <div class="row">
        ${_.filter((t) => t < s).map(
      (t) => a`<button class="btn chip" @click=${() => this.move({ bet: t })}>${t}</button>`
    )}
        <button class="btn" @click=${() => this.move({ bet: s })}>${this.t("h21_all_in", { n: s })}</button>
      </div>`;
  }
  _hand() {
    const s = this.state, t = s.phase[this.seat], n = t === "bust" || t === "aces" ? this.t(`h21_${t}`) : "";
    return a`<div class="mine">
      <div class="note">
        ${this.t("h21_hand", { n: s.points, bet: s.bets[this.seat] })}${n ? a` · <b>${n}</b>` : i}
      </div>
      <div class="hand">${s.hand.map((e) => a`<div class="held">${l(e, this.t)}</div>`)}</div>
      ${this.myTurn ? a`<div class="row">
              <button class="btn ${s.can_stand ? "" : "primary"}" @click=${() => this.move({ draw: !0 })}>
                ${this.t("h21_draw")}
              </button>
              <button class="btn" ?disabled=${!s.can_stand} @click=${() => this.move({ stand: !0 })}>
                ${this.t("h21_stand")}
              </button>
            </div>
            ${s.can_stand ? i : a`<div class="note">${this.t("h21_stand_from", { n: s.stand_from })}</div>`}` : a`<div class="note">${this.t("h21_wait")}</div>`}
    </div>`;
  }
  render() {
    const s = this.state, t = this.active && this.seat !== null && s.hand.length > 0;
    return a`<div class="panel">
      <div class="note">${this.t("h21_round", { n: s.round, total: s.rounds })}</div>
      <div class="seats">
        ${s.chips.map((n, e) => {
      const d = s.left.includes(e), h = s.phase[e], p = this.active && !d && (h === "bet" || h === "play");
      return a`<div class="seat ${p ? "on" : ""} ${d ? "gone" : ""}">
            <span class="name">${this.seatName(e)}</span>
            <b>🪙 ${n}</b>
            ${this.active && !d ? a`<span class="muted state">
                  ${s.counts[e] ? a`<span class="mini">${v()}</span>${s.counts[e]} · ` : i}${this.t(
        `h21_state_${h}`
      )}
                </span>` : i}
          </div>`;
    })}
      </div>
      ${t ? this._hand() : i}
      ${this.myTurn && !t ? this._bet() : i}
      ${t ? i : this._last()}
    </div>`;
  }
};
o.styles = [
  m,
  $,
  r`
      .state {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font-size: 12px;
        white-space: nowrap;
      }
      .chip {
        min-width: 56px;
        padding: 14px 0;
        border-radius: 50%;
        border: 3px dashed var(--fc-accent);
      }
      .held {
        width: clamp(62px, 18vw, 88px);
      }
      .title {
        font-weight: 600;
        margin-bottom: 6px;
      }
      .line {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 7px 0;
        border-top: 1px solid var(--fc-divider);
      }
      .who {
        flex: 0 0 96px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        font-size: 14px;
      }
      .who .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .who .muted {
        font-size: 12px;
      }
      .cards {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .cards > div {
        width: 38px;
      }
      .change {
        font-size: 16px;
      }
      .change.won {
        color: #2e9e4f;
      }
      .change.lost {
        color: var(--fc-danger);
      }
    `
];
let c = o;
customElements.define("family-chat-board-huszonegy", c);
