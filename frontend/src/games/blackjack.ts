import { css, html, nothing, type TemplateResult } from "lit";
import { BETS, bankStyles } from "./bank-styles";
import { cardStyles } from "./card-styles";
import { BoardElement, boardStyles } from "./common";
import { cardBack, cardFace } from "./french";
import type { GameStringKey } from "./strings";

interface Hand {
  cards: string[];
  bet: number;
  phase: string;
  points: number;
  soft: boolean;
}

interface Result {
  seat: number;
  hands: { cards: string[]; points: number; ended: string }[];
  change: number;
}

class BlackjackBoard extends BoardElement {
  private _cards(cards: string[]): TemplateResult {
    return html`<div class="cards">${cards.map((card) => html`<div>${cardFace(card, this.t)}</div>`)}</div>`;
  }

  private _ended(hand: { points: number; ended: string }): string {
    if (hand.ended === "blackjack") return this.t("bj_blackjack");
    const points = this.t("h21_points", { n: hand.points });
    if (hand.ended === "bust") return `${points} · ${this.t("h21_bust")}`;
    return hand.ended === "push" ? `${points} · ${this.t("bj_push")}` : points;
  }

  /** The settled round: the bank's cards and what everyone won or lost. */
  private _last(): TemplateResult | typeof nothing {
    const last = this.state.last;
    if (!last) return nothing;
    const bank = { points: last.points, ended: last.blackjack ? "blackjack" : last.points > 21 ? "bust" : "" };
    return html`<div class="card last">
      <div class="title">${this.t("h21_result", { n: last.round })}</div>
      <div class="line bank">
        <div class="who"><b>🏦 ${this.t("h21_bank")}</b><span class="muted">${this._ended(bank)}</span></div>
        ${this._cards(last.bank)}
      </div>
      ${last.results.map(
        (result: Result) => html`<div class="line">
          <div class="who">
            <b class="name">${this.seatName(result.seat)}</b>
            ${result.hands.map((hand) => html`<span class="muted">${this._ended(hand)}</span>`)}
          </div>
          <div class="split">${result.hands.map((hand) => this._cards(hand.cards))}</div>
          <b class="change ${result.change > 0 ? "won" : result.change < 0 ? "lost" : ""}"
            >${result.change > 0 ? "+" : result.change < 0 ? "−" : ""}${Math.abs(result.change)}</b
          >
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

  private _hand(hand: Hand, index: number, total: number): TemplateResult {
    const current = this.myTurn && index === this.state.current;
    // An ace that may still be 1 or 11: show both counts while it matters.
    const n = hand.soft && current ? `${hand.points - 10}/${hand.points}` : hand.points;
    const key = total > 1 ? "bj_hand_of" : "bj_hand";
    const special = hand.phase === "bust" ? "h21_bust" : hand.phase === "blackjack" ? "bj_blackjack" : null;
    return html`<div class="held-hand ${total > 1 && current ? "current" : ""}">
      <div class="note">
        ${this.t(key, { i: index + 1, n, bet: hand.bet })}${special ? html` · <b>${this.t(special)}</b>` : nothing}
      </div>
      <div class="hand">${hand.cards.map((card) => html`<div class="held">${cardFace(card, this.t)}</div>`)}</div>
    </div>`;
  }

  private _play(): TemplateResult {
    const s = this.state;
    return html`<div class="table">
        <div class="note">${this.t("bj_open")}</div>
        <div class="hand">
          <div class="held">${cardFace(s.open, this.t)}</div>
          <div class="held">${cardBack()}</div>
        </div>
      </div>
      <div class="hands ${s.hands.length > 1 ? "two" : ""}">
        ${s.hands.map((hand: Hand, index: number) => this._hand(hand, index, s.hands.length))}
      </div>
      ${this.myTurn
        ? html`<div class="row">
            <button class="btn primary" @click=${() => this.move({ draw: true })}>${this.t("bj_draw")}</button>
            <button class="btn primary" @click=${() => this.move({ stand: true })}>${this.t("h21_stand")}</button>
            ${s.can_double
              ? html`<button class="btn" @click=${() => this.move({ double: true })}>${this.t("bj_double")}</button>`
              : nothing}
            ${s.can_split
              ? html`<button class="btn" @click=${() => this.move({ split: true })}>${this.t("bj_split")}</button>`
              : nothing}
          </div>`
        : html`<div class="note">${this.t("h21_wait")}</div>`}`;
  }

  private _state(phase: string): string {
    const own = phase === "play" || phase === "done";
    return this.t(`${own ? "bj" : "h21"}_state_${phase}` as GameStringKey);
  }

  protected render(): TemplateResult {
    const s = this.state;
    const holding = this.active && s.hands.length > 0;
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
                  ${s.counts[seat] ? html`<span class="mini">${cardBack()}</span>${s.counts[seat]} · ` : nothing}${this._state(
                    phase,
                  )}
                </span>`
              : nothing}
          </div>`;
        })}
      </div>
      ${holding ? this._play() : nothing}
      ${this.myTurn && !holding ? this._bet() : nothing}
      ${holding ? nothing : this._last()}
    </div>`;
  }

  static styles = [
    boardStyles,
    cardStyles,
    bankStyles,
    css`
      .table {
        display: block;
        margin: 10px 0 4px;
      }
      .table .hand,
      .held-hand .hand {
        margin-top: 4px;
      }
      .table .held {
        width: clamp(52px, 14.6vw, 70px);
      }
      .hands {
        display: flex;
        gap: 6px;
      }
      .hands.two .held {
        width: clamp(50px, 15vw, 70px);
      }
      .held-hand {
        flex: 1;
        min-width: 0;
        padding: 2px 6px 8px;
        border: 2px solid transparent;
        border-radius: 12px;
      }
      .held-hand.current {
        border-color: var(--fc-accent);
      }
      .split {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
    `,
  ];
}

customElements.define("family-chat-board-blackjack", BlackjackBoard);
