import { b as s, A as p, a as v } from "./panel-DL2s697D.js";
import { B as _, b as y } from "./common-B67a60FC.js";
const k = "abcdefgh", S = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }, U = { q: 1, r: 2, b: 2, n: 2, p: 8 };
function z(x) {
  return k[x % 8] + String(Math.floor(x / 8) + 1);
}
const b = class b extends _ {
  constructor() {
    super(...arguments), this._selected = null, this._promotion = null;
  }
  willUpdate() {
    this.myTurn || (this._selected = null, this._promotion = null);
  }
  _click(t, i) {
    if (!this.myTurn) return;
    const n = this.state.moves ?? [];
    if (this._selected) {
      const a = n.filter((r) => r.startsWith(this._selected + t));
      if (a.length > 1) {
        this._promotion = { from: this._selected, to: t };
        return;
      }
      if (a.length === 1) {
        this.move({ from: this._selected, to: t }), this._selected = null;
        return;
      }
    }
    const o = i !== "." && i === i.toUpperCase() == (this.seat === 0);
    this._selected = o && n.some((a) => a.startsWith(t)) ? t : null;
  }
  _piece(t) {
    const i = t === t.toUpperCase();
    return s`<span class="piece ${i ? "w" : "b"}">${S[t.toLowerCase()]}︎</span>`;
  }
  _captured(t, i) {
    const n = [];
    for (const [o, a] of Object.entries(U)) {
      const r = i ? o.toUpperCase() : o, m = [...t].filter((c) => c === r).length;
      for (let c = m; c < a; c++) n.push(r);
    }
    return s`<span class="captured">${n.map((o) => this._piece(o))}</span>`;
  }
  render() {
    const t = this.state.board, i = this.seat === 1, n = this.myTurn ? this.state.moves ?? [] : [], o = new Set(this._selected ? n.filter((e) => e.startsWith(this._selected)).map((e) => e.slice(2, 4)) : []), a = this.state.last ?? [], r = this.state.check, m = i ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0], c = i ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7], h = i ? 0 : 1, u = this.state.history ?? [];
    return s`
      <div class="side">
        <span>${h === 0 ? "♔" : "♚"} ${this.seatName(h)}</span>${this._captured(t, h === 1)}
      </div>
      <div class="grid board" style="grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr))">
        ${m.flatMap(
      (e) => c.map((l) => {
        const $ = e * 8 + l, d = z($), f = t[$], w = (e + l) % 2 === 0;
        return s`<button
              class="cell ${w ? "dark" : "light"} ${a.includes(d) ? "last" : ""} ${this._selected === d ? "selected" : ""} ${r === d ? "check" : ""}"
              @click=${() => this._click(d, f)}
            >
              ${f === "." ? p : this._piece(f)}
              ${o.has(d) ? s`<i class=${f === "." ? "dot" : "ring"}></i>` : p}
              ${l === c[0] ? s`<small class="rank">${e + 1}</small>` : p}
              ${e === m[7] ? s`<small class="file">${k[l]}</small>` : p}
            </button>`;
      })
    )}
      </div>
      <div class="side">
        <span>${h === 0 ? "♚" : "♔"} ${this.seatName(1 - h)}</span>${this._captured(t, h === 0)}
      </div>
      ${r && this.active ? s`<p class="note check-note">${this.t("check")}</p>` : p}
      ${this._promotion ? s`<div class="promotion">
            <span>${this.t("promote")}</span>
            ${["q", "r", "b", "n"].map(
      (e) => s`<button
                @click=${() => {
        this.move({ ...this._promotion, promotion: e }), this._promotion = null, this._selected = null;
      }}
              >
                ${this._piece(this.seat === 0 ? e.toUpperCase() : e)}
              </button>`
    )}
          </div>` : p}
      ${u.length ? s`<ol class="history">
            ${Array.from(
      { length: Math.ceil(u.length / 2) },
      (e, l) => s`<li>${u[2 * l]} ${u[2 * l + 1] ?? ""}</li>`
    )}
          </ol>` : p}
    `;
  }
};
b.properties = { ..._.properties, _selected: { state: !0 }, _promotion: { state: !0 } }, b.styles = [
  y,
  v`
      .board {
        gap: 0;
        border-radius: 4px;
      }
      .cell {
        position: relative;
        font-size: clamp(18px, 9vw, 46px);
        line-height: 1;
      }
      .light {
        background: #eed9b6;
      }
      .dark {
        background: #b58863;
      }
      .last.light {
        background: #f3e78a;
      }
      .last.dark {
        background: #d6c35a;
      }
      .selected {
        box-shadow: inset 0 0 0 3px #2f7cf6;
      }
      .check {
        background: radial-gradient(circle, #ff3b30 20%, transparent 75%), #b58863;
      }
      .piece {
        font-family: "Segoe UI Symbol", "DejaVu Sans", "Noto Sans Symbols 2", sans-serif;
      }
      .piece.w {
        color: #fff;
        -webkit-text-stroke: 1.2px #222;
      }
      .piece.b {
        color: #1a1a1a;
        -webkit-text-stroke: 0.6px #000;
      }
      .dot {
        position: absolute;
        width: 26%;
        height: 26%;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.28);
      }
      .ring {
        position: absolute;
        inset: 4%;
        border-radius: 50%;
        border: 4px solid rgba(0, 0, 0, 0.28);
      }
      .rank,
      .file {
        position: absolute;
        font-size: 10px;
        font-weight: 600;
        color: rgba(0, 0, 0, 0.55);
      }
      .rank {
        top: 2px;
        left: 3px;
      }
      .file {
        bottom: 1px;
        right: 3px;
      }
      .side {
        display: flex;
        justify-content: space-between;
        align-items: center;
        max-width: min(480px, calc(100dvh - 260px));
        margin: 6px auto;
        font-size: 14px;
        min-height: 22px;
      }
      .captured {
        font-size: 16px;
        letter-spacing: -3px;
      }
      .check-note {
        color: var(--fc-danger);
        font-weight: 600;
      }
      .promotion {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
        margin: 10px 0;
      }
      .promotion button {
        font-size: 36px;
        width: 52px;
        height: 52px;
        border-radius: 10px;
        background: #eed9b6;
      }
      .history {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        max-width: min(480px, calc(100dvh - 260px));
        margin: 12px auto 0;
        padding-left: 24px;
        font-size: 13px;
        color: var(--fc-muted);
      }
      .history li {
        min-width: 80px;
      }
    `
];
let g = b;
customElements.define("family-chat-board-chess", g);
