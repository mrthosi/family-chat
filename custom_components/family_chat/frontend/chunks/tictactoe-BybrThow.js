import { b as t, a as f } from "./panel-Do_cEZhR.js";
import { B as u, b as $ } from "./common-vENk8xxP.js";
const d = ["✕", "◯"], i = class i extends u {
  render() {
    const n = this.state.board, l = n.length, m = new Set((this.state.line ?? []).map((s) => s.join(","))), p = this.state.last?.join(",");
    return t`
      <div class="legend">
        ${[0, 1].map((s) => t`<span><b class="m${s}">${d[s]}</b> ${this.seatName(s)}</span>`)}
      </div>
      <div class="grid ${l > 3 ? "big" : ""}" style="grid-template-columns:repeat(${l},1fr)">
        ${n.flatMap(
      (s, r) => s.map((a, c) => {
        const o = `${r},${c}`, b = a === null && this.myTurn;
        return t`<button
              class="cell ${m.has(o) ? "win" : ""} ${o === p ? "last" : ""}"
              ?disabled=${!b}
              @click=${() => this.move({ row: r, col: c })}
            >
              ${a === null ? "" : t`<span class="m${a}">${d[a]}</span>`}
            </button>`;
      })
    )}
      </div>
    `;
  }
};
i.styles = [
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
let e = i;
customElements.define("family-chat-board-tictactoe", e);
