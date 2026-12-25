import { b as a, A as i } from "./panel-C821c0j2.js";
import { b as l, a as r } from "./cards-2QRP-KiG.js";
import { B as v, b } from "./bank-styles-DfJkKOf4.js";
import { c as p } from "./card-styles-yTg8LPfK.js";
import { B as m, b as _ } from "./common-DfaxGL6h.js";
const o = class o extends m {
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
        ${v.filter((t) => t < s).map(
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
      <div class="hand">${s.hand.map((h) => a`<div class="held">${l(h, this.t)}</div>`)}</div>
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
        ${s.chips.map((n, h) => {
      const c = s.left.includes(h), e = s.phase[h], $ = this.active && !c && (e === "bet" || e === "play");
      return a`<div class="seat ${$ ? "on" : ""} ${c ? "gone" : ""}">
            <span class="name">${this.seatName(h)}</span>
            <b>🪙 ${n}</b>
            ${this.active && !c ? a`<span class="muted state">
                  ${s.counts[h] ? a`<span class="mini">${r()}</span>${s.counts[h]} · ` : i}${this.t(
        `h21_state_${e}`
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
o.styles = [_, p, b];
let d = o;
customElements.define("family-chat-board-huszonegy", d);
