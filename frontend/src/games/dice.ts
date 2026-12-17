import { css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";
import { LOWER, UPPER, allowedBoxes, diceScore, isJoker } from "./dice-score";
import type { GameStringKey } from "./strings";

const FACES = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
const ROLLS = 3;

class DiceBoard extends BoardElement {
  static properties = { ...BoardElement.properties, _held: { state: true } };
  private _held: boolean[] = [false, false, false, false, false];

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("state")) this._held = [...(this.state?.held ?? this._held)];
  }

  private _upper(sheet: Record<string, number>): number {
    return UPPER.reduce((a, box) => a + (sheet[box] ?? 0), 0);
  }

  private _row(box: string, seats: number[], sheets: Record<string, number>[], canScore: boolean): TemplateResult {
    const dice: number[] = this.state.dice;
    const mine = this.seat !== null ? sheets[this.seat] : undefined;
    const allowed = canScore && mine ? allowedBoxes(dice, mine) : [];
    return html`<tr>
      <th>${this.t(`box_${box}` as GameStringKey)}</th>
      ${seats.map((seat) => {
        const value = sheets[seat][box];
        if (value !== undefined) return html`<td>${value}</td>`;
        if (seat === this.seat && allowed.includes(box)) {
          return html`<td>
            <button class="pick" @click=${() => this.move({ box })}>${diceScore(box, dice, mine)}</button>
          </td>`;
        }
        return html`<td></td>`;
      })}
    </tr>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    const seats: number[] = s.order;
    const sheets: Record<string, number>[] = s.sheets;
    const dice: number[] = s.dice;
    const rolls: number = s.rolls;
    const mine = this.myTurn;
    const canRoll = mine && rolls < ROLLS;
    const canHold = mine && rolls > 0 && rolls < ROLLS;
    const canScore = mine && rolls > 0;
    const last = s.last;
    const extra: number[] = s.extra ?? seats.map(() => 0);
    const joker = canScore && this.seat !== null && isJoker(dice, sheets[this.seat]);
    return html`<div class="panel">
      ${last
        ? html`<div class="center small muted">
            ${this.t("scored", {
              name: this.seatName(last.seat),
              points: last.points,
              box: this.t(`box_${last.box}` as GameStringKey),
            })}
            ${last.dice.map((d: number) => FACES[d]).join("")}
            ${last.bonus ? html`<b class="bonus">+${last.bonus}</b>` : nothing}
          </div>`
        : nothing}
      ${this.active
        ? html`<div class="dice">
              ${dice.map(
                (d, i) => html`<button
                  class="die ${this._held[i] && rolls > 0 ? "held" : ""} ${d ? "" : "blank"}"
                  ?disabled=${!canHold}
                  @click=${() => {
                    this._held = this._held.map((h, j) => (j === i ? !h : h));
                  }}
                >
                  ${FACES[d] || "?"}
                </button>`,
              )}
            </div>
            ${mine
              ? html`<div class="center small muted">
                    ${rolls === 0 ? "" : canHold ? this.t("tap_to_hold") : this.t("pick_box")}
                    ${joker ? html`<div class="joker">${this.t("joker")}</div>` : nothing}
                  </div>
                  <div class="center">
                    <button
                      class="btn primary roll"
                      ?disabled=${!canRoll}
                      @click=${() => this.move({ roll: true, held: rolls === 0 ? [false, false, false, false, false] : this._held })}
                    >
                      🎲 ${this.t("rolls_left", { n: ROLLS - rolls })}
                    </button>
                  </div>`
              : nothing}`
        : nothing}
      <div class="sheet-wrap">
        <table>
          <thead>
            <tr>
              <th></th>
              ${seats.map(
                (seat) => html`<th class="player ${seat === this.seat ? "me" : ""} ${s.left.includes(seat) ? "gone" : ""}">
                  ${this.seatName(seat)}
                </th>`,
              )}
            </tr>
          </thead>
          <tbody>
            ${UPPER.map((box) => this._row(box, seats, sheets, canScore))}
            <tr class="sum">
              <th>${this.t("upper_bonus")}</th>
              ${seats.map((seat) => html`<td>${this._upper(sheets[seat]) >= 63 ? 35 : `${this._upper(sheets[seat])}/63`}</td>`)}
            </tr>
            ${LOWER.map((box) => this._row(box, seats, sheets, canScore))}
            ${extra.some((n) => n > 0)
              ? html`<tr class="sum">
                  <th>${this.t("five_bonus")}</th>
                  ${seats.map((seat) => html`<td>${extra[seat] || ""}</td>`)}
                </tr>`
              : nothing}
            <tr class="sum total">
              <th>${this.t("total")}</th>
              ${seats.map((seat) => html`<td>${s.scores[seat]}</td>`)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>`;
  }

  static styles = [
    boardStyles,
    css`
      .small {
        font-size: 13px;
      }
      .center {
        text-align: center;
      }
      .dice {
        display: flex;
        justify-content: center;
        gap: 6px;
        margin: 8px 0;
      }
      .die {
        font-size: clamp(44px, 15vw, 64px);
        line-height: 1;
        width: clamp(50px, 17vw, 72px);
        height: clamp(54px, 18vw, 76px);
        border-radius: 12px;
        border: 3px solid transparent;
        background: var(--fc-surface);
      }
      .die.held {
        border-color: var(--fc-accent);
        color: var(--fc-accent);
      }
      .die.blank {
        color: var(--fc-muted);
        font-size: 28px;
      }
      .die[disabled] {
        cursor: default;
      }
      .roll {
        margin: 6px 0 4px;
      }
      .roll[disabled] {
        opacity: 0.5;
      }
      .sheet-wrap {
        overflow-x: auto;
        margin-top: 12px;
      }
      table {
        border-collapse: collapse;
        width: 100%;
        font-size: 14px;
      }
      th,
      td {
        padding: 5px 6px;
        border-bottom: 1px solid var(--fc-divider);
        text-align: center;
        white-space: nowrap;
      }
      tbody th {
        text-align: left;
        font-weight: 400;
        position: sticky;
        left: 0;
        background: var(--fc-bg);
      }
      .player {
        max-width: 72px;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: 13px;
      }
      .player.me {
        color: var(--fc-accent);
      }
      .player.gone {
        color: var(--fc-muted);
        text-decoration: line-through;
      }
      .sum td,
      .sum th {
        color: var(--fc-muted);
        font-size: 13px;
      }
      .total td,
      .total th {
        color: var(--fc-text);
        font-weight: 700;
        font-size: 15px;
      }
      .joker,
      .bonus {
        color: var(--fc-accent);
        font-weight: 700;
      }
      .joker {
        font-size: 15px;
        margin-top: 2px;
      }
      .pick {
        min-width: 36px;
        padding: 2px 8px;
        border-radius: 10px;
        border: 1px dashed var(--fc-accent);
        color: var(--fc-accent);
        font-weight: 600;
      }
    `,
  ];
}

customElements.define("family-chat-board-dice", DiceBoard);
