import { css, html, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

const MARKS = ["✕", "◯"];

class TicTacToeBoard extends BoardElement {
  protected render(): TemplateResult {
    const board: (number | null)[][] = this.state.board;
    const size = board.length;
    const line = new Set<string>((this.state.line ?? []).map((c: number[]) => c.join(",")));
    const last = this.state.last?.join(",");
    return html`
      <div class="legend">
        ${[0, 1].map((seat) => html`<span><b class="m${seat}">${MARKS[seat]}</b> ${this.seatName(seat)}</span>`)}
      </div>
      <div class="grid ${size > 3 ? "big" : ""}" style="grid-template-columns:repeat(${size},minmax(0,1fr));grid-template-rows:repeat(${size},minmax(0,1fr))">
        ${board.flatMap((row, r) =>
          row.map((cell, c) => {
            const key = `${r},${c}`;
            const free = cell === null && this.myTurn;
            return html`<button
              class="cell ${line.has(key) ? "win" : ""} ${key === last ? "last" : ""}"
              ?disabled=${!free}
              @click=${() => this.move({ row: r, col: c })}
            >
              ${cell === null ? "" : html`<span class="m${cell}">${MARKS[cell]}</span>`}
            </button>`;
          }),
        )}
      </div>
    `;
  }

  static styles = [
    boardStyles,
    css`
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
    `,
  ];
}

customElements.define("family-chat-board-tictactoe", TicTacToeBoard);
