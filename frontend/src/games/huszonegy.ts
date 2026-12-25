import { css, html, nothing, type TemplateResult } from "lit";
import { cardBack, cardFace } from "./cards";
import { cardStyles } from "./card-styles";
import { BoardElement, boardStyles } from "./common";
import type { GameStringKey } from "./strings";

/** Bets offered as buttons, besides going all in. */
const BETS = [5, 10, 20, 50];

interface Result {
  seat: number;
  hand: string[];
  points: number;
  phase: string;
  change: number;
}

class HuszonegyBoard extends BoardElement {
  private _cards(cards: string[]): TemplateResult {
    return html`<div class="cards">${cards.map((card) => html`<div>${cardFace(card, this.t)}</div>`)}</div>`;
  }

  private _points(result: { points: number }, aces: boolean): string {
    if (aces) return this.t("h21_aces");
    const points = this.t("h21_points", { n: result.points });
    return result.points > 21 ? `${points} · ${this.t("h21_bust")}` : points;
  }

  /** The settled round: the bank's cards and what everyone won or lost. */
  private _last(): TemplateResult | typeof nothing {
    const last = this.state.last;
    if (!last) return nothing;
    return html`<div class="card last">
      <div class="title">${this.t("h21_result", { n: last.round })}</div>
      <div class="line bank">
        <div class="who">
          <b>🏦 ${this.t("h21_bank")}</b>
          <span class="muted">${last.bank.length ? this._points(last, last.aces) : this.t("h21_bank_idle")}</span>
        </div>
        ${this._cards(last.bank)}
      </div>
      ${last.results.map(
        (result: Result) => html`<div class="line">
          <div class="who">
            <b class="name">${this.seatName(result.seat)}</b>
            <span class="muted">${this._points(result, result.phase === "aces")}</span>
          </div>
          ${this._cards(result.hand)}
          <b class="change ${result.change > 0 ? "won" : "lost"}">${result.change > 0 ? "+" : "−"}${Math.abs(result.change)}</b>
        </div>`,
      )}
    </div>`;
  }

  private _bet(): TemplateResult {
    const chips = this.state.chips[this.seat!];
    return html`<div class="note">${this.t("h21_bet")}</div>
      <div class="row">
        ${BETS.filter((bet) => bet < chips).map(
          (bet) => html`<button class="btn chip" @click=${() => this.move({ bet })}>${bet}</button>`,
        )}
        <button class="btn" @click=${() => this.move({ bet: chips })}>${this.t("h21_all_in", { n: chips })}</button>
      </div>`;
  }

  private _hand(): TemplateResult {
    const s = this.state;
    const phase = s.phase[this.seat!];
    const special = phase === "bust" || phase === "aces" ? this.t(`h21_${phase}` as GameStringKey) : "";
    return html`<div class="mine">
      <div class="note">
        ${this.t("h21_hand", { n: s.points, bet: s.bets[this.seat!] })}${special ? html` · <b>${special}</b>` : nothing}
      </div>
      <div class="hand">${s.hand.map((card: string) => html`<div class="held">${cardFace(card, this.t)}</div>`)}</div>
      ${this.myTurn
        ? html`<div class="row">
              <button class="btn ${s.can_stand ? "" : "primary"}" @click=${() => this.move({ draw: true })}>
                ${this.t("h21_draw")}
              </button>
              <button class="btn" ?disabled=${!s.can_stand} @click=${() => this.move({ stand: true })}>
                ${this.t("h21_stand")}
              </button>
            </div>
            ${s.can_stand ? nothing : html`<div class="note">${this.t("h21_stand_from", { n: s.stand_from })}</div>`}`
        : html`<div class="note">${this.t("h21_wait")}</div>`}
    </div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    const holding = this.active && this.seat !== null && s.hand.length > 0;
    return html`<div class="panel">
      <div class="note">${this.t("h21_round", { n: s.round, total: s.rounds })}</div>
      <div class="seats">
        ${s.chips.map((chips: number, seat: number) => {
          const gone = s.left.includes(seat);
          const phase = s.phase[seat];
          const busy = this.active && !gone && (phase === "bet" || phase === "play");
          return html`<div class="seat ${busy ? "on" : ""} ${gone ? "gone" : ""}">
            <span class="name">${this.seatName(seat)}</span>
            <b>🪙 ${chips}</b>
            ${this.active && !gone
              ? html`<span class="muted state">
                  ${s.counts[seat] ? html`<span class="mini">${cardBack()}</span>${s.counts[seat]} · ` : nothing}${this.t(
                    `h21_state_${phase}` as GameStringKey,
                  )}
                </span>`
              : nothing}
          </div>`;
        })}
      </div>
      ${holding ? this._hand() : nothing}
      ${this.myTurn && !holding ? this._bet() : nothing}
      ${holding ? nothing : this._last()}
    </div>`;
  }

  static styles = [
    boardStyles,
    cardStyles,
    css`
      .state {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font-size: 12px;
        white-space: nowrap;
      }
      .chip {
        min-width: 56px;
        padding: 14px 0;
        border-radius: 50%;
        border: 3px dashed var(--fc-accent);
      }
      .held {
        width: clamp(62px, 18vw, 88px);
      }
      .title {
        font-weight: 600;
        margin-bottom: 6px;
      }
      .line {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 7px 0;
        border-top: 1px solid var(--fc-divider);
      }
      .who {
        flex: 0 0 96px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        font-size: 14px;
      }
      .who .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .who .muted {
        font-size: 12px;
      }
      .cards {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .cards > div {
        width: 38px;
      }
      .change {
        font-size: 16px;
      }
      .change.won {
        color: #2e9e4f;
      }
      .change.lost {
        color: var(--fc-danger);
      }
    `,
  ];
}

customElements.define("family-chat-board-huszonegy", HuszonegyBoard);
