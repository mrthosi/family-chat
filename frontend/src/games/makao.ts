import { css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { SUITS, cardBack, cardFace, cardName, suitSign } from "./cards";
import { cardStyles } from "./card-styles";
import { BoardElement, boardStyles } from "./common";
import type { GameStringKey } from "./strings";

interface LogEntry {
  seat: number;
  kind: "play" | "over" | "draw" | "missed" | "makao" | "forgot";
  card?: string;
  suit?: string;
  n?: number;
}

class MakaoBoard extends BoardElement {
  static properties = { ...BoardElement.properties, _call: { state: true }, _over: { state: true } };
  /** "Makaó!" was tapped for the next card. */
  private _call = false;
  /** The over whose suit is being chosen. */
  private _over: string | null = null;

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("state")) {
      if (!this.myTurn || this.state?.hand?.length !== 2) this._call = false;
      if (!this.myTurn || !this.state?.playable?.includes(this._over)) this._over = null;
    }
  }

  private _play(card: string, suit?: string): void {
    if (card[1] === "O" && !suit) {
      this._over = card;
      return;
    }
    this._over = null;
    this.move({ card, call: this._call, ...(suit ? { suit } : {}) });
  }

  private _logLine(entry: LogEntry): TemplateResult {
    const name = this.seatName(entry.seat);
    const card = entry.card ? cardName(entry.card, this.t) : "";
    const suit = entry.suit ? this.t(`suit_${entry.suit}` as GameStringKey) : "";
    return html`<div>${this.t(`makao_log_${entry.kind}` as GameStringKey, { name, card, suit, n: entry.n ?? 0 })}</div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    const hand: string[] = s.hand;
    const playable: string[] = s.playable;
    const mine = this.myTurn;
    const asked = s.top[1] === "O";
    const turn = this.active ? s.order[s.turn] : -1;
    return html`<div class="panel">
      <div class="seats">
        ${s.order.map(
          (seat: number) => html`<div class="seat ${seat === turn ? "on" : ""} ${s.left.includes(seat) ? "gone" : ""}">
            <span class="name">${this.seatName(seat)}</span>
            <span class="mini">${cardBack()}</span>
            <b title=${this.t("cards_n", { n: s.counts[seat] })}>${s.counts[seat]}</b>
          </div>`,
        )}
      </div>
      <div class="table">
        <div class="stack">${cardBack()}${this.t("talon", { n: s.talon })}</div>
        <div class="stack">${cardFace(s.top, this.t)}</div>
      </div>
      ${asked && this.active
        ? html`<div class="row asked">${this.t("makao_asked")} ${suitSign(s.suit, 28)} <b>${this.t(`suit_${s.suit}` as GameStringKey)}</b></div>`
        : nothing}
      <div class="log">${(s.log as LogEntry[]).slice(-3).map((entry) => this._logLine(entry))}</div>
      ${this._over
        ? html`<div class="card pick">
            <div class="note">${this.t("makao_pick_suit")}</div>
            <div class="row">
              ${SUITS.map(
                (suit) => html`<button class="btn suit-btn" @click=${() => this._play(this._over!, suit)}>
                  ${suitSign(suit, 32)}<span>${this.t(`suit_${suit}` as GameStringKey)}</span>
                </button>`,
              )}
            </div>
            <div class="row"><button class="btn" @click=${() => (this._over = null)}>${this.t("cancel")}</button></div>
          </div>`
        : nothing}
      ${mine && !this._over
        ? html`<div class="note">
              ${s.ace ? this.t("makao_hint_ace") : s.penalty ? this.t("makao_hint_seven", { n: s.penalty }) : nothing}
            </div>
            <div class="row">
              ${hand.length === 2 && playable.length
                ? html`<button
                    class="btn call ${this._call ? "primary" : ""}"
                    aria-pressed=${this._call ? "true" : "false"}
                    @click=${() => (this._call = !this._call)}
                  >
                    📣 ${this.t("makao_call")}${this._call ? " ✓" : ""}
                  </button>`
                : nothing}
              <button class="btn ${playable.length ? "" : "primary"}" @click=${() => this.move({ draw: true })}>
                ${s.ace ? this.t("makao_miss") : this.t("makao_draw", { n: s.penalty || 1 })}
              </button>
            </div>
            ${hand.length === 2 && playable.length && !this._call
              ? html`<div class="note">${this.t("makao_call_hint")}</div>`
              : nothing}`
        : nothing}
      ${this.seat === null
        ? nothing
        : html`<div class="hand ${hand.length > 8 ? "many" : ""}">
            ${hand.map((card) => {
              const can = mine && playable.includes(card);
              return html`<button class="${can ? "can" : mine ? "no" : ""}" ?disabled=${!can} @click=${() => this._play(card)}>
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
      .log {
        min-height: 54px;
        text-align: center;
        font-size: 13px;
        line-height: 18px;
        color: var(--fc-muted);
      }
      .log div:last-child {
        color: var(--fc-text);
      }
      .asked {
        font-size: 16px;
      }
      .suit-btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        min-width: 70px;
        padding: 10px 8px;
        border-radius: 14px;
        background: var(--fc-bg);
        font-size: 13px;
      }
      .call {
        border: 2px solid var(--fc-accent);
      }
    `,
  ];
}

customElements.define("family-chat-board-makao", MakaoBoard);
