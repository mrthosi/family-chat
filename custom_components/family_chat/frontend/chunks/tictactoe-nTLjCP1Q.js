import { b as t, a as f } from "./panel-DZKJ5bXb.js";
import { B as x, b as $ } from "./common-D07pcse6.js";
const m = ["✕", "◯"], r = class r extends x {
  render() {
    const n = this.state.board, e = n.length, d = new Set((this.state.line ?? []).map((a) => a.join(","))), p = this.state.last?.join(",");
    return t`
      <div class="legend">
        ${[0, 1].map((a) => t`<span><b class="m${a}">${m[a]}</b> ${this.seatName(a)}</span>`)}
      </div>
      <div class="grid ${e > 3 ? "big" : ""}" style="grid-template-columns:repeat(${e},minmax(0,1fr));grid-template-rows:repeat(${e},minmax(0,1fr))">
        ${n.flatMap(
      (a, l) => a.map((s, c) => {
        const o = `${l},${c}`, b = s === null && this.myTurn;
        return t`<button
              class="cell ${d.has(o) ? "win" : ""} ${o === p ? "last" : ""}"
              ?disabled=${!b}
              @click=${() => this.move({ row: l, col: c })}
            >
              ${s === null ? "" : t`<span class="m${s}">${m[s]}</span>`}
            </button>`;
      })
    )}
      </div>
    `;
  }
};
r.styles = [
  $,
  f`
      .grid {
        max-width: min(360px, calc(100dvh - 260px));
      }
      .grid.big {
        max-width: min(560px, calc(100dvh - 240px));
        gap: 1px;
        border-radius: 4px;
      }
      .cell {
        font-size: clamp(14px, 12vw, 64px);
      }
      .big .cell {
        font-size: clamp(10px, 4vw, 22px);
      }
      .cell:disabled {
        cursor: default;
      }
      .m0 {
        color: var(--p0);
      }
      .m1 {
        color: var(--p1);
      }
      .last {
        background: color-mix(in srgb, var(--fc-accent) 12%, var(--fc-surface));
      }
      .win {
        background: color-mix(in srgb, var(--fc-accent) 30%, var(--fc-surface));
      }
    `
];
let i = r;
customElements.define("family-chat-board-tictactoe", i);
