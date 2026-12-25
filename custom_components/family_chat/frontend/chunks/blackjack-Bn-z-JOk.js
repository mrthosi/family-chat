import { b as a, A as d, a as v } from "./panel-BxOQVzuP.js";
import { B as $, b as u } from "./bank-styles-D5p70Sag.js";
import { c as m } from "./card-styles-Cy5UZUl4.js";
import { B as _, b as k } from "./common-D-NdXhoV.js";
import { c as h, a as b } from "./french-Bu0bsJzW.js";
const r = class r extends _ {
  _cards(s) {
    return a`<div class="cards">${s.map((t) => a`<div>${h(t, this.t)}</div>`)}</div>`;
  }
  _ended(s) {
    if (s.ended === "blackjack") return this.t("bj_blackjack");
    const t = this.t("h21_points", { n: s.points });
    return s.ended === "bust" ? `${t} · ${this.t("h21_bust")}` : s.ended === "push" ? `${t} · ${this.t("bj_push")}` : t;
  }
  /** The settled round: the bank's cards and what everyone won or lost. */
  _last() {
    const s = this.state.last;
    if (!s) return d;
    const t = { points: s.points, ended: s.blackjack ? "blackjack" : s.points > 21 ? "bust" : "" };
    return a`<div class="card last">
      <div class="title">${this.t("h21_result", { n: s.round })}</div>
      <div class="line bank">
        <div class="who"><b>🏦 ${this.t("h21_bank")}</b><span class="muted">${this._ended(t)}</span></div>
        ${this._cards(s.bank)}
      </div>
      ${s.results.map(
      (i) => a`<div class="line">
          <div class="who">
            <b class="name">${this.seatName(i.seat)}</b>
            ${i.hands.map((n) => a`<span class="muted">${this._ended(n)}</span>`)}
          </div>
          <div class="split">${i.hands.map((n) => this._cards(n.cards))}</div>
          <b class="change ${i.change > 0 ? "won" : i.change < 0 ? "lost" : ""}"
            >${i.change > 0 ? "+" : i.change < 0 ? "−" : ""}${Math.abs(i.change)}</b
          >
        </div>`
    )}
    </div>`;
  }
  _bet() {
    const s = this.state.chips[this.seat];
    return a`<div class="note">${this.t("h21_bet")}</div>
      <div class="row">
        ${$.filter((t) => t < s).map(
      (t) => a`<button class="btn chip" @click=${() => this.move({ bet: t })}>${t}</button>`
    )}
        <button class="btn" @click=${() => this.move({ bet: s })}>${this.t("h21_all_in", { n: s })}</button>
      </div>`;
  }
  _hand(s, t, i) {
    const n = this.myTurn && t === this.state.current, e = s.soft && n ? `${s.points - 10}/${s.points}` : s.points, c = i > 1 ? "bj_hand_of" : "bj_hand", l = s.phase === "bust" ? "h21_bust" : s.phase === "blackjack" ? "bj_blackjack" : null;
    return a`<div class="held-hand ${i > 1 && n ? "current" : ""}">
      <div class="note">
        ${this.t(c, { i: t + 1, n: e, bet: s.bet })}${l ? a` · <b>${this.t(l)}</b>` : d}
      </div>
      <div class="hand">${s.cards.map((p) => a`<div class="held">${h(p, this.t)}</div>`)}</div>
    </div>`;
  }
  _play() {
    const s = this.state;
    return a`<div class="table">
        <div class="note">${this.t("bj_open")}</div>
        <div class="hand">
          <div class="held">${h(s.open, this.t)}</div>
          <div class="held">${b()}</div>
        </div>
      </div>
      <div class="hands ${s.hands.length > 1 ? "two" : ""}">
        ${s.hands.map((t, i) => this._hand(t, i, s.hands.length))}
      </div>
      ${this.myTurn ? a`<div class="row">
            <button class="btn primary" @click=${() => this.move({ draw: !0 })}>${this.t("bj_draw")}</button>
            <button class="btn primary" @click=${() => this.move({ stand: !0 })}>${this.t("h21_stand")}</button>
            ${s.can_double ? a`<button class="btn" @click=${() => this.move({ double: !0 })}>${this.t("bj_double")}</button>` : d}
            ${s.can_split ? a`<button class="btn" @click=${() => this.move({ split: !0 })}>${this.t("bj_split")}</button>` : d}
          </div>` : a`<div class="note">${this.t("h21_wait")}</div>`}`;
  }
  _state(s) {
    const t = s === "play" || s === "done";
    return this.t(`${t ? "bj" : "h21"}_state_${s}`);
  }
  render() {
    const s = this.state, t = this.active && s.hands.length > 0;
    return a`<div class="panel">
      <div class="note">${this.t("h21_round", { n: s.round, total: s.rounds })}</div>
      <div class="seats">
        ${s.chips.map((i, n) => {
      const e = s.left.includes(n), c = s.phase[n], l = this.active && !e && (c === "bet" || c === "play");
      return a`<div class="seat ${l ? "on" : ""} ${e ? "gone" : ""}">
            <span class="name">${this.seatName(n)}</span>
            <b>🪙 ${i}</b>
            ${this.active && !e ? a`<span class="muted state">
                  ${s.counts[n] ? a`<span class="mini">${b()}</span>${s.counts[n]} · ` : d}${this._state(
        c
      )}
                </span>` : d}
          </div>`;
    })}
      </div>
      ${t ? this._play() : d}
      ${this.myTurn && !t ? this._bet() : d}
      ${t ? d : this._last()}
    </div>`;
  }
};
r.styles = [
  k,
  m,
  u,
  v`
      .table {
        display: block;
        margin: 10px 0 4px;
      }
      .table .hand,
      .held-hand .hand {
        margin-top: 4px;
      }
      .table .held {
        width: clamp(52px, 14.6vw, 70px);
      }
      .hands {
        display: flex;
        gap: 6px;
      }
      .hands.two .held {
        width: clamp(50px, 15vw, 70px);
      }
      .held-hand {
        flex: 1;
        min-width: 0;
        padding: 2px 6px 8px;
        border: 2px solid transparent;
        border-radius: 12px;
      }
      .held-hand.current {
        border-color: var(--fc-accent);
      }
      .split {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
    `
];
let o = r;
customElements.define("family-chat-board-blackjack", o);
