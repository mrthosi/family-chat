import { LitElement, css, html, type TemplateResult } from "lit";
import type { GameTranslate } from "./strings";

/**
 * Base of every game board. The game screen sets these properties and
 * listens for "board-move" events; the server validates every move.
 */
export class BoardElement extends LitElement {
  static properties = {
    gameId: { attribute: false },
    state: { attribute: false },
    seat: { attribute: false },
    myTurn: { attribute: false },
    active: { attribute: false },
    players: { attribute: false },
    t: { attribute: false },
    nameOf: { attribute: false },
  };

  gameId = "";
  // Shape depends on the game.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  state: any = null;
  /** My seat, or null when watching. */
  seat: number | null = null;
  myTurn = false;
  active = false;
  players: string[] = [];
  t!: GameTranslate;
  nameOf: (userId: string) => string = (u) => u;

  /** Display name of a seat ("You" for me). */
  protected seatName(seat: number): string {
    return seat === this.seat ? this.t("you") : this.nameOf(this.players[seat] ?? "");
  }

  /** Players by score, best first; those who left are marked. */
  protected scoreboard(scores: number[], left: number[] = [], seats?: number[]): TemplateResult {
    const order = (seats ?? scores.map((_, seat) => seat)).slice().sort((a, b) => scores[b] - scores[a]);
    return html`<ol class="scoreboard">
      ${order.map(
        (seat) => html`<li class="${seat === this.seat ? "me" : ""} ${left.includes(seat) ? "gone" : ""}">
          <span class="name">${this.seatName(seat)}${left.includes(seat) ? ` (${this.t("left")})` : ""}</span>
          <b>${this.t("points", { n: scores[seat] })}</b>
        </li>`,
      )}
    </ol>`;
  }

  protected move(move: Record<string, unknown>): void {
    this.dispatchEvent(new CustomEvent("board-move", { detail: move, bubbles: true, composed: true }));
  }
}

export const boardStyles = css`
  :host {
    display: block;
    --p0: #e5484d;
    --p1: #0a84ff;
  }
  * {
    box-sizing: border-box;
  }
  button {
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
  }
  .legend {
    display: flex;
    justify-content: center;
    gap: 16px;
    margin-bottom: 10px;
    font-size: 14px;
    color: var(--fc-muted);
  }
  .legend b {
    color: var(--fc-text);
  }
  .grid {
    display: grid;
    width: 100%;
    max-width: min(480px, calc(100dvh - 260px));
    margin: 0 auto;
    aspect-ratio: 1;
    gap: 2px;
    background: var(--fc-divider);
    border-radius: 8px;
    overflow: hidden;
    touch-action: manipulation;
  }
  .cell {
    background: var(--fc-surface);
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    min-height: 0;
    aspect-ratio: 1;
    overflow: hidden;
    line-height: 1;
    font-weight: 700;
  }
  .btn {
    padding: 9px 18px;
    border-radius: 20px;
    font-weight: 600;
    background: var(--fc-surface);
  }
  .btn.primary {
    background: var(--fc-accent);
    color: var(--fc-accent-fg);
  }
  .scoreboard {
    list-style: none;
    padding: 0;
    margin: 16px auto 0;
    max-width: 420px;
  }
  .scoreboard li {
    display: flex;
    gap: 8px;
    padding: 7px 4px;
    border-bottom: 1px solid var(--fc-divider);
    font-size: 15px;
  }
  .scoreboard .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .scoreboard .me .name {
    font-weight: 600;
  }
  .scoreboard .gone {
    color: var(--fc-muted);
  }
  .panel {
    max-width: 520px;
    margin: 0 auto;
  }
  .card {
    background: var(--fc-surface);
    border-radius: 12px;
    padding: 12px 14px;
    margin: 10px 0;
  }
  .muted {
    color: var(--fc-muted);
  }
  input[type="text"] {
    width: 100%;
    min-width: 0;
    padding: 10px 12px;
    font: inherit;
    border-radius: 10px;
    border: 1px solid var(--fc-divider);
    background: var(--fc-surface);
    color: var(--fc-text);
  }
  .note {
    text-align: center;
    color: var(--fc-muted);
    font-size: 14px;
    margin: 8px 0;
  }
`;
