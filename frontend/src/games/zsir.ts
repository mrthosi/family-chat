import { css, html, nothing, type TemplateResult } from "lit";
import { cardBack, cardFace } from "./cards";
import { cardStyles } from "./card-styles";
import { BoardElement, boardStyles } from "./common";

class ZsirBoard extends BoardElement {
  private _teamName(team: number[]): string {
    return team.map((seat) => this.seatName(seat)).join(" + ");
  }

  /** The cards of a trick, one row for each time everyone played; the winning card is marked. */
  private _cards(cards: [number, string][], small = false): TemplateResult {
    const rank = cards[0][1][1];
    const best = cards.reduce((at, [, card], i) => (card[1] === rank || card[1] === "7" ? i : at), 0);
    const players = this.state.order.length;
    // A long finished trick is shown without names: the hand must stay in sight.
    const tiny = small && cards.length > players;
    const size = tiny ? "tiny" : small ? "small" : cards.length > Math.min(players, 4) ? "mid" : "";
    // Two players: two rounds fit in a row.
    const columns = tiny ? Math.min(cards.length, 10) : Math.min(cards.length, players === 2 ? 4 : players);
    return html`<div class="trick ${size}" style="grid-template-columns: repeat(${columns}, auto)">
      ${cards.map(
        ([seat, card], i) => html`<div class="stack ${i === best ? "wins" : ""}">
          ${cardFace(card, this.t)}${tiny ? nothing : html`<span>${this.seatName(seat)}</span>`}
        </div>`,
      )}
    </div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    const hand: string[] = s.hand;
    const playable: string[] = s.playable;
    const mine = this.myTurn;
    const size = s.order.length;
    const next = s.asking ? s.leader : s.order[(s.order.indexOf(s.leader) + s.trick.length) % size];
    return html`<div class="panel">
      <div class="seats">
        ${s.teams.map(
          (team: number[], index: number) => html`<div
            class="seat ${this.active && team.includes(next) ? "on" : ""} ${team.every((seat) => s.left.includes(seat)) ? "gone" : ""}"
          >
            <span class="name wide">${this._teamName(team)}</span> <b>${this.t("points", { n: s.scores[index] })}</b>
          </div>`,
        )}
      </div>
      ${s.last
        ? html`<div class="last">
            <div class="note">${this.t("zsir_last", { name: this.seatName(s.last.seat), n: s.last.points })}</div>
            ${this._cards(s.last.cards, true)}
          </div>`
        : nothing}
      ${this.active && s.talon && size >= 4 ? html`<div class="note">${this.t("talon", { n: s.talon })}</div>` : nothing}
      ${this.active
        ? html`<div class="table">
            ${s.talon && size < 4 ? html`<div class="stack talon">${cardBack()}${this.t("talon", { n: s.talon })}</div>` : nothing}
            ${s.trick.length
              ? this._cards(s.trick)
              : html`<div class="empty">${this.t("zsir_lead", { name: this.seatName(s.leader) })}</div>`}
          </div>`
        : nothing}
      ${mine && s.asking
        ? html`<div class="note">${this.t("zsir_ask", { name: this.seatName(s.winning) })}</div>
            <div class="row">
              <button class="btn primary" @click=${() => this.move({ stop: true })}>${this.t("zsir_stop")}</button>
            </div>`
        : nothing}
      ${this.seat === null
        ? nothing
        : html`<div class="hand">
            ${hand.map((card) => {
              const can = mine && playable.includes(card);
              return html`<button
                class="${can ? "can" : mine ? "no" : ""}"
                ?disabled=${!can}
                @click=${() => this.move({ card })}
              >
                ${cardFace(card, this.t)}
              </button>`;
            })}
          </div>`}
    </div>`;
  }

  static styles = [
    boardStyles,
    cardStyles,
    css`
      .seat .wide {
        max-width: 200px;
      }
      .trick {
        display: grid;
        justify-content: center;
        gap: 6px;
      }
      .talon {
        width: 50px;
        font-size: 11px;
      }
      .trick .stack {
        width: 72px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        padding: 3px;
        border-radius: 10px;
      }
      .trick .stack.wins {
        background: var(--fc-accent);
        color: var(--fc-accent-fg);
      }
      .trick.mid .stack {
        width: 58px;
        font-size: 12px;
      }
      .trick.small .stack {
        width: 46px;
        font-size: 11px;
      }
      .trick.tiny {
        gap: 2px;
      }
      .trick.tiny .stack {
        width: 32px;
        padding: 2px;
        border-radius: 6px;
      }
      .trick.tiny .face {
        margin-bottom: 0;
      }
      .last {
        margin-top: 10px;
      }
      .empty {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 112px;
        min-width: 150px;
        padding: 0 14px;
        border: 2px dashed var(--fc-divider);
        border-radius: 12px;
        color: var(--fc-muted);
        font-size: 14px;
      }
    `,
  ];
}

customElements.define("family-chat-board-zsir", ZsirBoard);
