import { css, html, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

type Cell = [number, number];
interface Ship {
  cells: Cell[];
  sunk: boolean;
}

/** A random valid fleet: straight ships that do not touch, not even at corners. */
export function randomFleet(size: number, lengths: number[]): Cell[][] {
  for (;;) {
    const ships: Cell[][] = [];
    const blocked = new Set<string>();
    for (const length of lengths) {
      let placed: Cell[] | null = null;
      for (let attempt = 0; attempt < 200 && !placed; attempt++) {
        const horizontal = Math.random() < 0.5;
        const r = Math.floor(Math.random() * (horizontal ? size : size - length + 1));
        const c = Math.floor(Math.random() * (horizontal ? size - length + 1 : size));
        const cells: Cell[] = Array.from({ length }, (_, i) => (horizontal ? [r, c + i] : [r + i, c]));
        if (!cells.some(([cr, cc]) => blocked.has(`${cr},${cc}`))) placed = cells;
      }
      if (!placed) break;
      ships.push(placed);
      for (const [r, c] of placed) {
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) blocked.add(`${r + dr},${c + dc}`);
      }
    }
    if (ships.length === lengths.length) return ships;
  }
}

class BattleshipBoard extends BoardElement {
  static properties = { ...BoardElement.properties, _draft: { state: true } };
  private _draft: Cell[][] | null = null;

  private _grid(
    ships: Ship[],
    shots: [number, number, boolean][],
    opts: { target?: boolean; small?: boolean },
  ): TemplateResult {
    const size: number = this.state.size;
    const shipAt = new Map<string, Ship>();
    for (const ship of ships) for (const [r, c] of ship.cells) shipAt.set(`${r},${c}`, ship);
    const shotAt = new Map<string, boolean>(shots.map(([r, c, hit]) => [`${r},${c}`, hit]));
    // Water around a sunk ship is known to be empty.
    const clear = new Set<string>();
    for (const ship of ships) {
      if (!ship.sunk) continue;
      for (const [r, c] of ship.cells) {
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) clear.add(`${r + dr},${c + dc}`);
      }
    }
    const last = this.state.last as [number, number, number] | null;
    return html`<div class="grid sea ${opts.small ? "small" : ""}" style="grid-template-columns:repeat(${size},minmax(0,1fr));grid-template-rows:repeat(${size},minmax(0,1fr))">
      ${Array.from({ length: size }, (_, r) =>
        Array.from({ length: size }, (_, c) => {
          const key = `${r},${c}`;
          const ship = shipAt.get(key);
          const shot = shotAt.get(key);
          const canFire = !!opts.target && this.myTurn && shot === undefined && !clear.has(key);
          const isLast = !!last && last[1] === r && last[2] === c && (opts.target ? last[0] === this.seat : last[0] !== this.seat);
          return html`<button
            class="cell ${ship ? (ship.sunk ? "sunk" : "ship") : ""} ${clear.has(key) && !ship ? "clear" : ""} ${isLast ? "last" : ""}"
            ?disabled=${!canFire}
            @click=${() => this.move({ action: "fire", row: r, col: c })}
          >
            ${shot === undefined ? "" : shot ? html`<span class="hit">✕</span>` : html`<span class="miss">•</span>`}
          </button>`;
        }),
      )}
    </div>`;
  }

  protected render(): TemplateResult {
    const seat = this.seat;
    const fleets: (Ship[] | null)[] = this.state.fleets;
    const shots: [number, number, boolean][][] = this.state.shots;
    if (seat === null) return html``;
    const other = 1 - seat;
    if (fleets[seat] === null) {
      if (!this.active) return html``;
      const draft = (this._draft ??= randomFleet(this.state.size, this.state.fleet_sizes));
      return html`
        <p class="note">${this.t("place_ships")}</p>
        ${this._grid(
          draft.map((cells) => ({ cells, sunk: false })),
          [],
          {},
        )}
        <div class="row">
          <button class="btn" @click=${() => (this._draft = randomFleet(this.state.size, this.state.fleet_sizes))}>
            🎲 ${this.t("shuffle")}
          </button>
          <button class="btn primary" @click=${() => this.move({ action: "place", ships: draft })}>${this.t("ready")}</button>
        </div>
      `;
    }
    const hits = shots[seat].filter((s) => s[2]).length;
    return html`
      ${fleets[other] === null && this.active
        ? html`<p class="note">${this.t("waiting_ships", { name: this.seatName(other) })}</p>`
        : html`<h3>${this.t("enemy_waters")} <small>${this.t("hits", { n: hits })}</small></h3>
            ${this._grid(fleets[other] ?? [], shots[seat], { target: true })}`}
      <h3>${this.t("your_fleet")}</h3>
      ${this._grid(fleets[seat] ?? [], shots[other], { small: true })}
    `;
  }

  static styles = [
    boardStyles,
    css`
      h3 {
        font-size: 14px;
        text-align: center;
        margin: 10px 0 6px;
        color: var(--fc-muted);
      }
      h3 small {
        font-weight: 400;
      }
      .sea {
        gap: 1px;
        border-radius: 4px;
        background: color-mix(in srgb, #0a84ff 35%, var(--fc-divider));
        max-width: min(420px, calc(100dvh - 340px));
      }
      .sea.small {
        max-width: min(240px, 60vw);
      }
      .sea .cell {
        background: color-mix(in srgb, #0a84ff 12%, var(--fc-bg));
        font-size: clamp(10px, 4vw, 20px);
      }
      .sea .cell:disabled {
        cursor: default;
      }
      .sea .cell.clear {
        background: color-mix(in srgb, #0a84ff 4%, var(--fc-bg));
      }
      .sea .cell.ship {
        background: #8e9aa6;
      }
      .sea .cell.sunk {
        background: #3a3f45;
      }
      .sea .cell.last {
        outline: 2px solid #ffd60a;
        outline-offset: -2px;
      }
      .hit {
        color: #ff3b30;
      }
      .miss {
        color: var(--fc-muted);
      }
      .row {
        display: flex;
        justify-content: center;
        gap: 10px;
        margin-top: 14px;
      }
    `,
  ];
}

customElements.define("family-chat-board-battleship", BattleshipBoard);
