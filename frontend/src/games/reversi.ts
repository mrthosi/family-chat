import { css, html, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

class ReversiBoard extends BoardElement {
  protected render(): TemplateResult {
    const board: (number | null)[][] = this.state.board;
    const moves = new Set<string>((this.state.moves ?? []).map((m: number[]) => m.join(",")));
    const flipped = new Set<string>((this.state.flipped ?? []).map((m: number[]) => m.join(",")));
    const last = this.state.last?.join(",");
    const counts: number[] = this.state.counts ?? [0, 0];
    return html`
      <div class="legend">
        ${[0, 1].map((seat) => html`<span><i class="disc d${seat}"></i> ${this.seatName(seat)}: <b>${counts[seat]}</b></span>`)}
      </div>
      <div class="grid" style="grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr))">
        ${board.flatMap((row, r) =>
          row.map((cell, c) => {
            const key = `${r},${c}`;
            const playable = this.myTurn && moves.has(key);
            return html`<button class="cell" ?disabled=${!playable} @click=${() => this.move({ row: r, col: c })}>
              ${cell === null
                ? playable
                  ? html`<i class="hint"></i>`
                  : ""
                : html`<i class="disc d${cell} ${key === last ? "last" : ""} ${flipped.has(key) ? "flipped" : ""}"></i>`}
            </button>`;
          }),
        )}
      </div>
      ${this.state.passed && this.active
        ? html`<p class="note">${this.t("passed", { name: this.seatName(1 - this.state.turn) })}</p>`
        : ""}
    `;
  }

  static styles = [
    boardStyles,
    css`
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
    `,
  ];
}

customElements.define("family-chat-board-reversi", ReversiBoard);
