import { css, html, nothing, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

const FILES = "abcdefgh";
// Filled glyphs for both colours (text presentation, never emoji).
const GLYPH: Record<string, string> = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const START_COUNT: Record<string, number> = { q: 1, r: 2, b: 2, n: 2, p: 8 };

function squareName(index: number): string {
  return FILES[index % 8] + String(Math.floor(index / 8) + 1);
}

class ChessBoard extends BoardElement {
  static properties = { ...BoardElement.properties, _selected: { state: true }, _promotion: { state: true } };
  private _selected: string | null = null;
  private _promotion: { from: string; to: string } | null = null;

  protected willUpdate(): void {
    if (!this.myTurn) {
      this._selected = null;
      this._promotion = null;
    }
  }

  private _click(square: string, piece: string): void {
    if (!this.myTurn) return;
    const moves: string[] = this.state.moves ?? [];
    if (this._selected) {
      const targets = moves.filter((m) => m.startsWith(this._selected! + square));
      if (targets.length > 1) {
        this._promotion = { from: this._selected, to: square };
        return;
      }
      if (targets.length === 1) {
        this.move({ from: this._selected, to: square });
        this._selected = null;
        return;
      }
    }
    const mine = piece !== "." && (piece === piece.toUpperCase()) === (this.seat === 0);
    this._selected = mine && moves.some((m) => m.startsWith(square)) ? square : null;
  }

  private _piece(piece: string): TemplateResult {
    const white = piece === piece.toUpperCase();
    return html`<span class="piece ${white ? "w" : "b"}">${GLYPH[piece.toLowerCase()]}︎</span>`;
  }

  private _captured(board: string, white: boolean): TemplateResult {
    // Pieces of this colour that are no longer on the board.
    const out: string[] = [];
    for (const [kind, count] of Object.entries(START_COUNT)) {
      const letter = white ? kind.toUpperCase() : kind;
      const left = [...board].filter((p) => p === letter).length;
      for (let i = left; i < count; i++) out.push(letter);
    }
    return html`<span class="captured">${out.map((p) => this._piece(p))}</span>`;
  }

  protected render(): TemplateResult {
    const board: string = this.state.board;
    const flipped = this.seat === 1;
    const moves: string[] = this.myTurn ? (this.state.moves ?? []) : [];
    const targets = new Set(this._selected ? moves.filter((m) => m.startsWith(this._selected!)).map((m) => m.slice(2, 4)) : []);
    const last: string[] = this.state.last ?? [];
    const check: string | null = this.state.check;
    const rows = flipped ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
    const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const top = flipped ? 0 : 1;
    const history: string[] = this.state.history ?? [];
    return html`
      <div class="side">
        <span>${top === 0 ? "♔" : "♚"} ${this.seatName(top)}</span>${this._captured(board, top === 1)}
      </div>
      <div class="grid board" style="grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr))">
        ${rows.flatMap((rank) =>
          cols.map((file) => {
            const index = rank * 8 + file;
            const name = squareName(index);
            const piece = board[index];
            const dark = (rank + file) % 2 === 0;
            return html`<button
              class="cell ${dark ? "dark" : "light"} ${last.includes(name) ? "last" : ""} ${this._selected === name
                ? "selected"
                : ""} ${check === name ? "check" : ""}"
              @click=${() => this._click(name, piece)}
            >
              ${piece === "." ? nothing : this._piece(piece)}
              ${targets.has(name) ? html`<i class=${piece === "." ? "dot" : "ring"}></i>` : nothing}
              ${file === cols[0] ? html`<small class="rank">${rank + 1}</small>` : nothing}
              ${rank === rows[7] ? html`<small class="file">${FILES[file]}</small>` : nothing}
            </button>`;
          }),
        )}
      </div>
      <div class="side">
        <span>${top === 0 ? "♚" : "♔"} ${this.seatName(1 - top)}</span>${this._captured(board, top === 0)}
      </div>
      ${check && this.active ? html`<p class="note check-note">${this.t("check")}</p>` : nothing}
      ${this._promotion
        ? html`<div class="promotion">
            <span>${this.t("promote")}</span>
            ${["q", "r", "b", "n"].map(
              (p) => html`<button
                @click=${() => {
                  this.move({ ...this._promotion!, promotion: p });
                  this._promotion = null;
                  this._selected = null;
                }}
              >
                ${this._piece(this.seat === 0 ? p.toUpperCase() : p)}
              </button>`,
            )}
          </div>`
        : nothing}
      ${history.length
        ? html`<ol class="history">
            ${Array.from(
              { length: Math.ceil(history.length / 2) },
              (_, i) => html`<li>${history[2 * i]} ${history[2 * i + 1] ?? ""}</li>`,
            )}
          </ol>`
        : nothing}
    `;
  }

  static styles = [
    boardStyles,
    css`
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
    `,
  ];
}

customElements.define("family-chat-board-chess", ChessBoard);
