import { w as d, b as m, a as v } from "./panel-C_nzJFK7.js";
import { B as k, b as y } from "./common--WkHLo_q.js";
const x = class x extends k {
  _line(r, i, o, p, n) {
    const [c, h, l, t] = r === "h" ? [o, i, o + 1, i] : [o, i, o, i + 1], s = p === null;
    return d`<g class="line ${s ? "free" : `p${p}`} ${n ? "last" : ""} ${s && this.myTurn ? "playable" : ""}"
      @click=${() => s && this.myTurn && this.move({ dir: r, row: i, col: o })}>
      <line class="hit" x1=${c} y1=${h} x2=${l} y2=${t}></line>
      <line class="stroke" x1=${c} y1=${h} x2=${l} y2=${t}></line>
    </g>`;
  }
  render() {
    const r = this.state.size, i = this.state.h, o = this.state.v, p = this.state.boxes, n = this.state.last, c = (t, s, e) => !!n && n[0] === t && n[1] === s && n[2] === e, h = this.state.scores, l = 0.35;
    return m`
      <div class="legend">
        ${[0, 1].map((t) => m`<span class="s${t}"><i></i> ${this.seatName(t)}: <b>${h[t]}</b></span>`)}
      </div>
      <svg viewBox="${-l} ${-l} ${r + 2 * l} ${r + 2 * l}">
        ${p.flatMap(
      (t, s) => t.map(
        (e, a) => e === null ? d`` : d`<rect class="box p${e}" x=${a + 0.08} y=${s + 0.08} width="0.84" height="0.84" rx="0.08"></rect>`
      )
    )}
        ${i.flatMap((t, s) => t.map((e, a) => this._line("h", s, a, e, c("h", s, a))))}
        ${o.flatMap((t, s) => t.map((e, a) => this._line("v", s, a, e, c("v", s, a))))}
        ${Array.from(
      { length: r + 1 },
      (t, s) => Array.from({ length: r + 1 }, (e, a) => d`<circle class="dot" cx=${a} cy=${s} r="0.09"></circle>`)
    )}
      </svg>
    `;
  }
};
x.styles = [
  y,
  v`
      svg {
        display: block;
        width: 100%;
        max-width: min(480px, calc(100dvh - 260px));
        margin: 0 auto;
        touch-action: manipulation;
      }
      .legend i {
        display: inline-block;
        width: 12px;
        height: 12px;
        border-radius: 3px;
        vertical-align: -1px;
      }
      .s0 i {
        background: var(--p0);
      }
      .s1 i {
        background: var(--p1);
      }
      .dot {
        fill: var(--fc-text);
      }
      .hit {
        stroke: transparent;
        stroke-width: 0.32;
      }
      .stroke {
        stroke-width: 0.09;
        stroke-linecap: round;
      }
      .free .stroke {
        stroke: var(--fc-divider);
        stroke-width: 0.04;
        stroke-dasharray: 0.08 0.08;
      }
      .playable {
        cursor: pointer;
      }
      .playable:hover .stroke {
        stroke: var(--fc-muted);
        stroke-dasharray: none;
      }
      .p0 .stroke {
        stroke: var(--p0);
      }
      .p1 .stroke {
        stroke: var(--p1);
      }
      .last .stroke {
        stroke-width: 0.14;
      }
      .box.p0 {
        fill: color-mix(in srgb, var(--p0) 30%, transparent);
      }
      .box.p1 {
        fill: color-mix(in srgb, var(--p1) 30%, transparent);
      }
    `
];
let $ = x;
customElements.define("family-chat-board-dots", $);
