import { b as t, a as u } from "./panel-Do_cEZhR.js";
import { B as m, b as f } from "./common-vENk8xxP.js";
const e = class e extends m {
  render() {
    const c = this.state.board, r = new Set((this.state.moves ?? []).map((s) => s.join(","))), p = new Set((this.state.flipped ?? []).map((s) => s.join(","))), h = this.state.last?.join(","), b = this.state.counts ?? [0, 0];
    return t`
      <div class="legend">
        ${[0, 1].map((s) => t`<span><i class="disc d${s}"></i> ${this.seatName(s)}: <b>${b[s]}</b></span>`)}
      </div>
      <div class="grid" style="grid-template-columns:repeat(8,1fr)">
        ${c.flatMap(
      (s, d) => s.map((l, n) => {
        const a = `${d},${n}`, o = this.myTurn && r.has(a);
        return t`<button class="cell" ?disabled=${!o} @click=${() => this.move({ row: d, col: n })}>
              ${l === null ? o ? t`<i class="hint"></i>` : "" : t`<i class="disc d${l} ${a === h ? "last" : ""} ${p.has(a) ? "flipped" : ""}"></i>`}
            </button>`;
      })
    )}
      </div>
      ${this.state.passed && this.active ? t`<p class="note">${this.t("passed", { name: this.seatName(1 - this.state.turn) })}</p>` : ""}
    `;
  }
};
e.styles = [
  f,
  u`
      .grid {
        background: #0d5c36;
        gap: 1px;
      }
      .cell {
        background: #1c8a52;
      }
      .cell:disabled {
        cursor: default;
      }
      .disc {
        display: inline-block;
        width: 80%;
        height: 80%;
        border-radius: 50%;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
        transition: background 0.3s;
      }
      .legend .disc {
        width: 14px;
        height: 14px;
        vertical-align: -2px;
      }
      .d0 {
        background: #111;
      }
      .d1 {
        background: #f5f5f5;
      }
      .last {
        outline: 3px solid #ffd60a;
        outline-offset: -3px;
      }
      .flipped {
        outline: 2px solid rgba(255, 214, 10, 0.5);
        outline-offset: -2px;
      }
      .hint {
        width: 26%;
        height: 26%;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.25);
      }
    `
];
let i = e;
customElements.define("family-chat-board-reversi", i);
