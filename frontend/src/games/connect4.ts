import { css, html, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

class ConnectFourBoard extends BoardElement {
  protected render(): TemplateResult {
    const board: (number | null)[][] = this.state.board;
    const line = new Set<string>((this.state.line ?? []).map((c: number[]) => c.join(",")));
    const last = this.state.last?.join(",");
    return html`
      <div class="legend">
        ${[0, 1].map((seat) => html`<span><i class="disc d${seat}"></i> ${this.seatName(seat)}</span>`)}
      </div>
      <div class="frame">
        ${board[0].map(
          (_, c) => html`<button
            class="column"
            ?disabled=${!this.myTurn || board[0][c] !== null}
            @click=${() => this.move({ col: c })}
          >
            ${board.map(
              (row, r) =>
                html`<span class="hole">
                  ${row[c] === null
                    ? ""
                    : html`<i
                        class="disc d${row[c]} ${line.has(`${r},${c}`) ? "win" : ""} ${last === `${r},${c}` ? "last" : ""}"
                      ></i>`}
                </span>`,
            )}
          </button>`,
        )}
      </div>
    `;
  }

  static styles = [
    boardStyles,
    css`
      :host {
        --p0: #e5484d;
        --p1: #f5c400;
      }
      .frame {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 4px;
        width: 100%;
        max-width: min(480px, calc((100dvh - 260px) * 7 / 6));
        margin: 0 auto;
        padding: 6px;
        border-radius: 12px;
        background: #1f4fbf;
      }
      .column {
        display: grid;
        grid-template-rows: repeat(6, 1fr);
        gap: 4px;
        border-radius: 8px;
      }
      .column:not(:disabled):hover,
      .column:not(:disabled):active {
        background: rgba(255, 255, 255, 0.15);
      }
      .column:disabled {
        cursor: default;
      }
      .hole {
        aspect-ratio: 1;
        border-radius: 50%;
        background: var(--fc-bg);
        display: flex;
      }
      .disc {
        display: inline-block;
        width: 100%;
        height: 100%;
        border-radius: 50%;
      }
      .legend .disc {
        width: 14px;
        height: 14px;
        vertical-align: -2px;
      }
      .d0 {
        background: var(--p0);
      }
      .d1 {
        background: var(--p1);
      }
      .last {
        box-shadow: inset 0 0 0 3px rgba(255, 255, 255, 0.6);
      }
      .win {
        box-shadow: inset 0 0 0 4px #fff;
      }
    `,
  ];
}

customElements.define("family-chat-board-connect4", ConnectFourBoard);
