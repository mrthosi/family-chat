import { w as h, b as a, A as k, a as A } from "./panel-C821c0j2.js";
import { B as H, b as S } from "./bank-styles-DfJkKOf4.js";
import { c as T } from "./card-styles-yTg8LPfK.js";
import { B as R, b as E } from "./common-DfaxGL6h.js";
const n = "#1d2330", L = "#cf2030", M = "#fffefa", Z = "#f6d3b0", p = "#f0b429";
function j(r) {
  return r[0] === "X";
}
function K(r) {
  return r[0] === "h" || r[0] === "d" || r === "XR";
}
const N = {
  s: "M0,-10C3,-5.5 9.5,-2 9.5,3C9.5,6.4 7,8 4.8,8C3,8 1.6,7 0.9,5.6C1.1,7.8 1.9,9.4 3.2,10.4H-3.2C-1.9,9.4 -1.1,7.8 -0.9,5.6C-1.6,7 -3,8 -4.8,8C-7,8 -9.5,6.4 -9.5,3C-9.5,-2 -3,-5.5 0,-10Z",
  h: "M0,10C-4,5 -10,1 -10,-4.2C-10,-7.8 -7.2,-9.6 -4.8,-9.6C-2.5,-9.6 -0.7,-8.2 0,-6.2C0.7,-8.2 2.5,-9.6 4.8,-9.6C7.2,-9.6 10,-7.8 10,-4.2C10,1 4,5 0,10Z",
  d: "M0,-10.5C2,-6.5 4.8,-3 8,0C4.8,3 2,6.5 0,10.5C-2,6.5 -4.8,3 -8,0C-4.8,-3 -2,-6.5 0,-10.5Z",
  c: "M0,-10A4.7,4.7 0 0 1 3.6,-2.3A4.8,4.8 0 1 1 0.9,4.6C1.1,7.4 1.9,9.3 3.2,10.4H-3.2C-1.9,9.3 -1.1,7.4 -0.9,4.6A4.8,4.8 0 1 1 -3.6,-2.3A4.7,4.7 0 0 1 0,-10Z"
}, m = (r) => r === "h" || r === "d" ? L : n;
function u(r, t, i, s = 1, e = 0) {
  return h`<path d=${N[r]} fill=${m(r)} transform="translate(${t} ${i}) rotate(${e}) scale(${s})"/>`;
}
const c = 37, f = 50, l = 63, y = {
  2: [[f, 30], [f, 110]],
  3: [[f, 30], [f, 70], [f, 110]],
  4: [[c, 30], [l, 30], [c, 110], [l, 110]],
  5: [[c, 30], [l, 30], [f, 70], [c, 110], [l, 110]],
  6: [[c, 30], [l, 30], [c, 70], [l, 70], [c, 110], [l, 110]],
  7: [[c, 30], [l, 30], [f, 50], [c, 70], [l, 70], [c, 110], [l, 110]],
  8: [[c, 30], [l, 30], [f, 50], [c, 70], [l, 70], [f, 90], [c, 110], [l, 110]],
  9: [[c, 28], [l, 28], [c, 56], [l, 56], [f, 70], [c, 84], [l, 84], [c, 112], [l, 112]],
  T: [[c, 28], [l, 28], [f, 42], [c, 56], [l, 56], [c, 84], [l, 84], [f, 98], [c, 112], [l, 112]]
};
function _(r, t) {
  const i = r === "h" || r === "d", s = i ? "#c22a35" : "#27447c", e = i ? "#27447c" : "#c22a35", o = t === "K" ? "#8b7f74" : t === "Q" ? "#8a4b22" : "#d59a3d", d = h`
    <path d="M41,28V38C41,45 45.5,49 50,49C54.5,49 59,45 59,38V28Z" fill=${Z} stroke=${n} stroke-width="1"/>
    <circle cx="46" cy="36" r="1.2" fill=${n}/><circle cx="54" cy="36" r="1.2" fill=${n}/>
    <path d="M43.8,33.4C44.8,32.6 46.6,32.6 47.6,33.3M52.4,33.3C53.4,32.6 55.2,32.6 56.2,33.4M50,36.6L49,40H51" fill="none" stroke=${n} stroke-width="0.9" stroke-linecap="round"/>`, $ = h`
    <path d="M23,70C23,58 32,53 43,51L50,57L57,51C68,53 77,58 77,70Z" fill=${s} stroke=${n} stroke-width="1.1"/>
    <path d="M43,51L50,57L57,51L60,55L50,65L40,55Z" fill=${p} stroke=${n} stroke-width="0.9"/>
    <path d="M29,70C30,64 33,60 37,58M71,70C70,64 67,60 63,58" fill="none" stroke=${p} stroke-width="2.4"/>`;
  return t === "K" ? h`
      <path d="M38,28C35,38 36,46 40,51H60C64,46 65,38 62,28Z" fill=${o} stroke=${n} stroke-width="1"/>
      ${$}${d}
      <path d="M41,38C41,50 45,57 50,58.5C55,57 59,50 59,38C57,42 54,42.4 50,41.6C46,42.4 43,42 41,38Z" fill=${o} stroke=${n} stroke-width="0.9"/>
      <path d="M47.6,45H52.4" stroke="#8f3328" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M38,29L35,14L43,20L50,10L57,20L65,14L62,29C54,26.6 46,26.6 38,29Z" fill=${p} stroke=${n} stroke-width="1" stroke-linejoin="round"/>
      <circle cx="50" cy="22" r="1.9" fill=${e}/><circle cx="42.6" cy="23.6" r="1.3" fill=${s}/><circle cx="57.4" cy="23.6" r="1.3" fill=${s}/>` : t === "Q" ? h`
      <path d="M50,18C36,18 34,30 35,40C35.6,48 32,52 33,57H67C68,52 64.4,48 65,40C66,30 64,18 50,18Z" fill=${o} stroke=${n} stroke-width="1"/>
      ${$}${d}
      <path d="M41,34C42,28 46,26.6 50,25.4C54,26.6 58,28 59,34L60,27C55,22 45,22 40,27Z" fill=${o} stroke=${n} stroke-width="0.7"/>
      <circle cx="44" cy="40.6" r="1.8" fill="#ec9d8a" opacity="0.75"/><circle cx="56" cy="40.6" r="1.8" fill="#ec9d8a" opacity="0.75"/>
      <path d="M47.4,43.6C49,42.6 51,42.6 52.6,43.6C51,45.4 49,45.4 47.4,43.6Z" fill="#b5303a"/>
      <path d="M39,25L37,15L43.6,19L50,12L56.4,19L63,15L61,25C54,22.6 46,22.6 39,25Z" fill=${p} stroke=${n} stroke-width="1" stroke-linejoin="round"/>
      <circle cx="50" cy="12" r="1.8" fill=${e} stroke=${n} stroke-width="0.6"/>
      <circle cx="50" cy="59.6" r="2.2" fill=${e} stroke=${n} stroke-width="0.7"/>` : h`
    <path d="M38,26C36,36 36,44 40,48H60C64,44 64,36 62,26Z" fill=${o} stroke=${n} stroke-width="1"/>
    ${$}${d}
    <path d="M46.6,43.8C48.6,45.4 51.4,45.4 53.4,43.8" fill="none" stroke="#9b3b2e" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M36,28C34,17 43,13 52,14C61,15 66,20 64,28C55,25 45,25 36,28Z" fill=${s} stroke=${n} stroke-width="1"/>
    <path d="M36,28.6C45,25 55,25 64,28.6" fill="none" stroke=${p} stroke-width="2.6"/>
    <path d="M61,24C70,21 73,15 70,9C63,11 59,16 59,22Z" fill=${e} stroke=${n} stroke-width="0.9"/>`;
}
function P(r) {
  const t = r ? L : n, i = r ? "#27447c" : "#8d95a5", s = "JOKER".split("").map((o, d) => h`<text x="12" y=${22 + d * 14} text-anchor="middle">${o}</text>`), e = h`<g font-size="14" font-weight="700" font-family="Arial, Helvetica, sans-serif" fill=${t}>${s}</g>`;
  return h`${e}<g transform="rotate(180 50 70)">${e}</g>
    <path d="M50,42C44,24 30,24 25,38C33,35 37,43 38,54ZM50,42C56,24 70,24 75,38C67,35 63,43 62,54Z" fill=${t} stroke=${n} stroke-width="1"/>
    <path d="M38,54C40,40 46,32 50,24C54,32 60,40 62,54Z" fill=${i} stroke=${n} stroke-width="1"/>
    <circle cx="25" cy="39" r="3.4" fill=${p} stroke=${n} stroke-width="0.8"/><circle cx="75" cy="39" r="3.4" fill=${p} stroke=${n} stroke-width="0.8"/><circle cx="50" cy="23" r="3.4" fill=${p} stroke=${n} stroke-width="0.8"/>
    <path d="M38,53V64C38,74 44,80 50,80C56,80 62,74 62,64V53Z" fill=${Z} stroke=${n} stroke-width="1"/>
    <path d="M37,54C45,50.6 55,50.6 63,54" fill="none" stroke=${p} stroke-width="3"/>
    <circle cx="45" cy="62" r="1.5" fill=${n}/><circle cx="55" cy="62" r="1.5" fill=${n}/>
    <circle cx="50" cy="66.4" r="2" fill="#e2574c"/>
    <path d="M42.6,69C45,76 55,76 57.4,69C53,71.4 47,71.4 42.6,69Z" fill="#fff" stroke=${n} stroke-width="0.9"/>
    <path d="M50,82L40,79L31,90L38,92L36,103L46,97L50,107L54,97L64,103L62,92L69,90L60,79Z" fill=${t} stroke=${n} stroke-width="1" stroke-linejoin="round"/>
    <circle cx="50" cy="90" r="2.6" fill=${p} stroke=${n} stroke-width="0.7"/>`;
}
function V(r, t) {
  if (j(r)) return t(r === "XR" ? "french_joker_red" : "french_joker_black");
  const [i, s] = r, e = "AJQK".includes(s) ? t(`french_${s}`) : s === "T" ? "10" : s;
  return `${t(`french_${i}`)} ${e}`;
}
function v(r, t) {
  let i;
  if (j(r))
    i = P(r === "XR");
  else {
    const [s, e] = r, o = e === "T" ? "10" : e, d = h`
      <text x="13" y="23" text-anchor="middle" font-size="23" font-weight="700" font-family="Arial, Helvetica, sans-serif" letter-spacing=${e === "T" ? -2.5 : 0} fill=${m(s)}>${o}</text>
      ${u(s, 13, 36, 0.8)}`;
    let $;
    e === "A" ? $ = u(s, 50, 70, s === "s" ? 2.9 : 2.3) : e in y ? $ = h`${y[e].map(([b, x]) => u(s, b, x, 0.86, x > 70 ? 180 : 0))}` : $ = h`<rect x="23" y="8" width="54" height="124" rx="3" fill=${K(r) ? "#fdeeda" : "#eaf0fa"} stroke=${m(s)} stroke-width="0.9"/>
        ${_(s, e)}<g transform="rotate(180 50 70)">${_(s, e)}</g>
        <path d="M23,70H77" stroke=${n} stroke-width="1.1"/>`, i = h`${$}${d}<g transform="rotate(180 50 70)">${d}</g>`;
  }
  return a`<svg class="face" viewBox="0 0 100 140" role="img" aria-label=${V(r, t)}>
    <rect x="1" y="1" width="98" height="138" rx="8" fill=${M} stroke="#8b909c" stroke-width="1.5"></rect>
    ${i}
  </svg>`;
}
function g() {
  return a`<svg class="face" viewBox="0 0 100 140" aria-hidden="true">
    <rect x="1" y="1" width="98" height="138" rx="8" fill=${M} stroke="#8b909c" stroke-width="1.5"></rect>
    <rect x="7" y="7" width="86" height="126" rx="5" fill="#27447c"></rect>
    ${Array.from(
    { length: 5 },
    (r, t) => Array.from(
      { length: 4 },
      (i, s) => h`<path d="M0,-11L9,0L0,11L-9,0Z" transform="translate(${20 + s * 20} ${22 + t * 24})" fill="none" stroke="#a9bfe8" stroke-width="1.6"/>
          <circle cx=${20 + s * 20} cy=${22 + t * 24} r="2.4" fill="#a9bfe8"/>`
    )
  )}
  </svg>`;
}
const w = class w extends R {
  _cards(t) {
    return a`<div class="cards">${t.map((i) => a`<div>${v(i, this.t)}</div>`)}</div>`;
  }
  _ended(t) {
    if (t.ended === "blackjack") return this.t("bj_blackjack");
    const i = this.t("h21_points", { n: t.points });
    return t.ended === "bust" ? `${i} · ${this.t("h21_bust")}` : t.ended === "push" ? `${i} · ${this.t("bj_push")}` : i;
  }
  /** The settled round: the bank's cards and what everyone won or lost. */
  _last() {
    const t = this.state.last;
    if (!t) return k;
    const i = { points: t.points, ended: t.blackjack ? "blackjack" : t.points > 21 ? "bust" : "" };
    return a`<div class="card last">
      <div class="title">${this.t("h21_result", { n: t.round })}</div>
      <div class="line bank">
        <div class="who"><b>🏦 ${this.t("h21_bank")}</b><span class="muted">${this._ended(i)}</span></div>
        ${this._cards(t.bank)}
      </div>
      ${t.results.map(
      (s) => a`<div class="line">
          <div class="who">
            <b class="name">${this.seatName(s.seat)}</b>
            ${s.hands.map((e) => a`<span class="muted">${this._ended(e)}</span>`)}
          </div>
          <div class="split">${s.hands.map((e) => this._cards(e.cards))}</div>
          <b class="change ${s.change > 0 ? "won" : s.change < 0 ? "lost" : ""}"
            >${s.change > 0 ? "+" : s.change < 0 ? "−" : ""}${Math.abs(s.change)}</b
          >
        </div>`
    )}
    </div>`;
  }
  _bet() {
    const t = this.state.chips[this.seat];
    return a`<div class="note">${this.t("h21_bet")}</div>
      <div class="row">
        ${H.filter((i) => i < t).map(
      (i) => a`<button class="btn chip" @click=${() => this.move({ bet: i })}>${i}</button>`
    )}
        <button class="btn" @click=${() => this.move({ bet: t })}>${this.t("h21_all_in", { n: t })}</button>
      </div>`;
  }
  _hand(t, i, s) {
    const e = this.myTurn && i === this.state.current, o = t.soft && e ? `${t.points - 10}/${t.points}` : t.points, d = s > 1 ? "bj_hand_of" : "bj_hand", $ = t.phase === "bust" ? "h21_bust" : t.phase === "blackjack" ? "bj_blackjack" : null;
    return a`<div class="held-hand ${s > 1 && e ? "current" : ""}">
      <div class="note">
        ${this.t(d, { i: i + 1, n: o, bet: t.bet })}${$ ? a` · <b>${this.t($)}</b>` : k}
      </div>
      <div class="hand">${t.cards.map((b) => a`<div class="held">${v(b, this.t)}</div>`)}</div>
    </div>`;
  }
  _play() {
    const t = this.state;
    return a`<div class="table">
        <div class="note">${this.t("bj_open")}</div>
        <div class="hand">
          <div class="held">${v(t.open, this.t)}</div>
          <div class="held">${g()}</div>
        </div>
      </div>
      <div class="hands ${t.hands.length > 1 ? "two" : ""}">
        ${t.hands.map((i, s) => this._hand(i, s, t.hands.length))}
      </div>
      ${this.myTurn ? a`<div class="row">
            <button class="btn primary" @click=${() => this.move({ draw: !0 })}>${this.t("bj_draw")}</button>
            <button class="btn primary" @click=${() => this.move({ stand: !0 })}>${this.t("h21_stand")}</button>
            ${t.can_double ? a`<button class="btn" @click=${() => this.move({ double: !0 })}>${this.t("bj_double")}</button>` : k}
            ${t.can_split ? a`<button class="btn" @click=${() => this.move({ split: !0 })}>${this.t("bj_split")}</button>` : k}
          </div>` : a`<div class="note">${this.t("h21_wait")}</div>`}`;
  }
  _state(t) {
    const i = t === "play" || t === "done";
    return this.t(`${i ? "bj" : "h21"}_state_${t}`);
  }
  render() {
    const t = this.state, i = this.active && t.hands.length > 0;
    return a`<div class="panel">
      <div class="note">${this.t("h21_round", { n: t.round, total: t.rounds })}</div>
      <div class="seats">
        ${t.chips.map((s, e) => {
      const o = t.left.includes(e), d = t.phase[e], $ = this.active && !o && (d === "bet" || d === "play");
      return a`<div class="seat ${$ ? "on" : ""} ${o ? "gone" : ""}">
            <span class="name">${this.seatName(e)}</span>
            <b>🪙 ${s}</b>
            ${this.active && !o ? a`<span class="muted state">
                  ${t.counts[e] ? a`<span class="mini">${g()}</span>${t.counts[e]} · ` : k}${this._state(
        d
      )}
                </span>` : k}
          </div>`;
    })}
      </div>
      ${i ? this._play() : k}
      ${this.myTurn && !i ? this._bet() : k}
      ${i ? k : this._last()}
    </div>`;
  }
};
w.styles = [
  E,
  T,
  S,
  A`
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
let C = w;
customElements.define("family-chat-board-blackjack", C);
