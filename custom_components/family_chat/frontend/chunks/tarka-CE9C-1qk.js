import { w as r, b as l, A as c, a as S } from "./panel-CUFJ9DL5.js";
import { c as A } from "./card-styles-CQoY4iOF.js";
import { B as w, b as T } from "./common-DSK_ykkq.js";
const C = ["r", "y", "g", "b"], h = "#fffaf0", f = "#2c2540", Z = "ui-rounded, 'Trebuchet MS', Verdana, sans-serif", $ = {
  r: ["#ef6a5a", "#d63a3a", "#8f1f2b"],
  y: ["#ffd45c", "#f2ae1c", "#8a5600"],
  g: ["#63c07a", "#2f9a56", "#14582f"],
  b: ["#5fa8ea", "#2a74c9", "#143f7d"]
};
function p(i, t, a, s, e, o = 0) {
  let n;
  switch (i) {
    case "r":
      n = r`<path d="M1,-11C3,-6 8,-3.5 8,3C8,7.6 4.4,10.5 0,10.5C-4.4,10.5 -8,7.6 -8,3C-8,0 -6.4,-2.2 -4.6,-4C-4.4,-2 -3.6,-0.8 -2.2,-0.4C-2.8,-4.4 -1.8,-8.4 1,-11Z" fill=${e} />`;
      break;
    case "y":
      n = r`<circle r="5.4" fill=${e} />${Array.from(
        { length: 8 },
        (u, d) => r`<path d="M-1.9,-7L0,-11L1.9,-7Z" fill=${e} transform="rotate(${d * 45})"/>`
      )}`;
      break;
    case "g":
      n = r`<path d="M-8,9.5C-9.5,-2 -3,-9.5 9,-9.5C10,2 4,9.5 -4.6,7L-6.6,10.5Z" fill=${e} />`;
      break;
    default:
      n = r`<path d="M0,-11C4,-5 7.6,-1 7.6,3.2C7.6,7.6 4.2,10.5 0,10.5C-4.2,10.5 -7.6,7.6 -7.6,3.2C-7.6,-1 -4,-5 0,-11Z" fill=${e} />`;
  }
  return r`<g transform="translate(${t} ${a}) rotate(${o}) scale(${s})">${n}</g>`;
}
function E(i, t, a, s) {
  return r`<g transform="translate(${i} ${t}) scale(${a})" fill="none" stroke=${s} stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-17,8C-15,-14 13,-16 16,5"/><path d="M8.5,-1L16.4,7L22,-3"/>
    <circle cx="0" cy="8" r="5" fill=${s} stroke="none"/></g>`;
}
function F(i, t, a, s) {
  const e = r`<path d="M-15,-7H13M5,-15L14,-7L5,1"/>`;
  return r`<g transform="translate(${i} ${t}) scale(${a})" fill="none" stroke=${s} stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">
    ${e}<g transform="rotate(180)">${e}</g></g>`;
}
function N(i, t, a, s, e) {
  return r`<text x=${t} y=${a} text-anchor="middle" font-size=${s} font-weight="800" font-family=${Z} fill=${e}>${i}</text>`;
}
function k(i, t, a, s, e) {
  if (i === "S") return E(t, a, s / 34, e);
  if (i === "R") return F(t, a, s / 34, e);
  const o = i === "D" ? "+2" : i === "F" ? "+4" : i, n = o.length > 1 ? s * 1.1 : s * 1.4, u = i === "6" || i === "9";
  return r`${N(o, t, a + n * 0.36, n, e)}
    ${u ? r`<rect x=${t - s * 0.32} y=${a + n * 0.46} width=${s * 0.64} height=${s * 0.09} rx="1" fill=${e} />` : ""}`;
}
function g(i, t, a, s = !0) {
  return r`<g transform="translate(${i} ${t}) scale(${a})">
    ${C.map(
    (e, o) => r`<g transform="rotate(${o * 90 + 45})">
        <path d="M0,0C-22,-12 -19,-40 0,-40C19,-40 22,-12 0,0Z" fill=${$[e][1]} stroke=${h} stroke-width="2"/>
        ${s ? p(e, 0, -25, 0.85, h, -o * 90 - 45) : ""}</g>`
  )}</g>`;
}
function L(i, t) {
  if (i[0] === "w") return t(`tarka_${i}`);
  const a = /\d/.test(i[1]) ? i[1] : t(`tarka_sym_${i[1]}`);
  return `${t(`tarka_${i[0]}`)} ${a}`;
}
function b(i, t = 28) {
  return l`<svg class="suit" width=${t} height=${t} viewBox="-16 -16 32 32" aria-hidden="true">
    ${r`<circle r="15" fill=${$[i][1]} stroke=${$[i][2]} stroke-width="1.5"/>${p(i, 0, 0, 0.9, h)}`}
  </svg>`;
}
function x(i, t, a) {
  const [s, e] = i, o = s === "w", [n, u, d] = o ? ["#4b3f6b", f, "#171226"] : $[s], v = o ? r`${g(17, 20, 0.29, !1)}` : r`${k(e, 17, 19, 15, h)}${p(s, 17, 42, 0.62, h)}`, M = o ? r`${g(50, 78, 0.98)}
        ${e === "F" ? r`<circle cx="50" cy="78" r="17" fill=${h} stroke=${f} stroke-width="2"/>${N("+4", 50, 86, 21, f)}` : r`<circle cx="50" cy="78" r="6" fill=${h} />`}` : r`${p(s, 50, 78, 4.4, n)}
        <circle cx="50" cy="78" r="29" fill=${h} stroke=${d} stroke-width="1.5"/>
        ${k(e, 50, 78, 34, d)}`;
  return l`<svg class="face" viewBox="0 0 100 156" role="img" aria-label=${L(i, t)}>
    ${r`<rect x="1" y="1" width="98" height="154" rx="13" fill=${u} stroke=${d} stroke-width="1.5"/>
      ${M}${v}<g transform="rotate(180 50 78)">${v}</g>
      ${a ? r`<rect x="4" y="4" width="92" height="148" rx="10" fill="none" stroke=${$[a][1]} stroke-width="7"/>` : ""}`}
  </svg>`;
}
function y() {
  return l`<svg class="face" viewBox="0 0 100 156" aria-hidden="true">
    ${r`<rect x="1" y="1" width="98" height="154" rx="13" fill=${f} stroke="#171226" stroke-width="1.5"/>
      <rect x="8" y="8" width="84" height="140" rx="8" fill="none" stroke="#8f82b8" stroke-width="1.5"/>
      ${g(50, 44, 0.62, !1)}${g(50, 112, 0.62, !1)}`}
  </svg>`;
}
const _ = class _ extends w {
  constructor() {
    super(...arguments), this._call = !1, this._wild = null;
  }
  willUpdate(t) {
    t.has("state") && ((!this.myTurn || this.state?.hand?.length !== 2) && (this._call = !1), (!this.myTurn || !this.state?.playable?.includes(this._wild)) && (this._wild = null));
  }
  _colourName(t) {
    return this.t(`tarka_${t}`);
  }
  _play(t, a) {
    if (t[0] === "w" && !a) {
      this._wild = t;
      return;
    }
    this._wild = null, this.move({ card: t, call: this._call, ...a ? { colour: a } : {} });
  }
  _logLine(t) {
    return l`<div>
      ${this.t(`tarka_log_${t.kind}`, {
      name: this.seatName(t.seat),
      card: t.card ? L(t.card, this.t) : "",
      colour: t.colour ? this._colourName(t.colour) : "",
      n: t.n ?? 0
    })}
    </div>`;
  }
  /** The result of the deal before and the scores, when playing for points. */
  _scores() {
    const t = this.state;
    return t.target ? l`${t.last ? l`<div class="card note">
            ${t.last.winner === null ? this.t("tarka_result_none", { n: t.last.deal }) : this.t("tarka_result", { n: t.last.deal, name: this.seatName(t.last.winner), points: t.last.points })}
          </div>` : c}
      ${this.scoreboard(t.scores, t.left)}` : c;
  }
  _hint() {
    const t = this.state;
    return t.out !== null ? this.t("tarka_hint_back", { name: this.seatName(t.out) }) : t.penalty ? this.t("tarka_hint_penalty", { n: t.penalty }) : t.drawn ? this.t("tarka_hint_drawn") : "";
  }
  _actions() {
    const t = this.state, a = t.hand.length === 2 && t.playable.length > 0, s = t.out !== null || t.drawn;
    return l`<div class="note">${this._hint()}</div>
      <div class="row">
        ${a ? l`<button
              class="btn call ${this._call ? "primary" : ""}"
              aria-pressed=${this._call ? "true" : "false"}
              @click=${() => this._call = !this._call}
            >
              📣 ${this.t("tarka_call")}${this._call ? " ✓" : ""}
            </button>` : c}
        <button
          class="btn ${t.playable.length ? "" : "primary"}"
          @click=${() => this.move(s ? { pass: !0 } : { draw: !0 })}
        >
          ${t.out !== null ? this.t("tarka_let_go") : t.drawn ? this.t("tarka_keep") : this.t("tarka_draw", { n: t.penalty || 1 })}
        </button>
      </div>
      ${a && !this._call ? l`<div class="note">${this.t("tarka_call_hint")}</div>` : c}`;
  }
  _hand() {
    const t = this.state, a = t.hand, s = t.drawn ? a.indexOf(t.drawn) : -1;
    return l`<div class="hand ${a.length > 8 ? "many" : ""}">
      ${a.map((e, o) => {
      const n = this.myTurn && t.playable.includes(e) && (s < 0 || o === s);
      return l`<button class="${n ? "can" : this.myTurn ? "no" : ""}" ?disabled=${!n} @click=${() => this._play(e)}>
          ${x(e, this.t)}
        </button>`;
    })}
    </div>`;
  }
  render() {
    const t = this.state, a = this.active ? t.order[t.turn] : -1;
    return l`<div class="panel">
      ${t.target ? l`<div class="note">${this.t("tarka_deal", { n: t.deal, target: t.target })}</div>` : c}
      <div class="seats">
        <span class="dir" role="img" aria-label=${this.t("tarka_dir")} title=${this.t("tarka_dir")}>${t.dir > 0 ? "→" : "←"}</span>
        ${t.order.map(
      (s) => l`<div class="seat ${s === a ? "on" : ""} ${t.left.includes(s) ? "gone" : ""}">
            <span class="name">${this.seatName(s)}</span>
            <span class="mini">${y()}</span>
            <b title=${this.t("cards_n", { n: t.counts[s] })}>${t.counts[s]}</b>
          </div>`
    )}
      </div>
      <div class="table">
        <div class="stack">${y()}${this.t("talon", { n: t.talon })}</div>
        <div class="stack">${x(t.top, this.t, t.top[0] === "w" ? t.colour : void 0)}</div>
      </div>
      ${this.active && !t.penalty ? l`<div class="row colour">
            ${this.t("tarka_colour")} ${b(t.colour)} <b>${this._colourName(t.colour)}</b>
          </div>` : c}
      <div class="log">${t.log.slice(-4).map((s) => this._logLine(s))}</div>
      ${this._wild ? l`<div class="card">
            <div class="note">${this.t("tarka_pick")}</div>
            <div class="row">
              ${C.map(
      (s) => l`<button class="btn colour-btn" @click=${() => this._play(this._wild, s)}>
                  ${b(s, 38)}<span>${this._colourName(s)}</span>
                </button>`
    )}
            </div>
            <div class="row"><button class="btn" @click=${() => this._wild = null}>${this.t("cancel")}</button></div>
          </div>` : this.myTurn ? this._actions() : c}
      ${this.seat === null ? c : this._hand()} ${this._scores()}
    </div>`;
  }
};
_.properties = { ...w.properties, _call: { state: !0 }, _wild: { state: !0 } }, _.styles = [
  T,
  A,
  S`
      .dir {
        align-self: center;
        font-size: 20px;
        font-weight: 700;
        color: var(--fc-accent);
      }
      .log {
        min-height: 72px;
        text-align: center;
        font-size: 13px;
        line-height: 18px;
        color: var(--fc-muted);
      }
      .log div:last-child {
        color: var(--fc-text);
      }
      .colour {
        font-size: 16px;
      }
      .colour-btn {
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
let m = _;
customElements.define("family-chat-board-tarka", m);
