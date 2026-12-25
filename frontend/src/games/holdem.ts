import { css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { cardStyles } from "./card-styles";
import { BoardElement, boardStyles } from "./common";
import { cardBack, cardFace } from "./french";
import type { GameStringKey } from "./strings";

interface Result {
  seat: number;
  hand: string[] | null;
  rank: string | null;
  best: string[] | null;
  won: number;
  change: number;
}

class HoldemBoard extends BoardElement {
  static properties = {
    ...BoardElement.properties,
    _amount: { state: true },
    _seen: { state: true },
  };

  /** The bet chosen with the slider; null: the smallest raise. */
  private _amount: number | null = null;
  /** The last deal whose result I have put away. */
  private _seen = -1;
  private _game = "";
  private _spot = "";

  protected willUpdate(changed: PropertyValues): void {
    if (!changed.has("state") && !changed.has("gameId")) return;
    const s = this.state;
    if (this._game !== this.gameId) {
      this._game = this.gameId;
      this._spot = "";
      // Opened in the middle of a deal: the result before it is old news.
      const begun = s.street > 0 || s.acted.includes(this.seat);
      this._seen = begun ? (s.last?.deal ?? 0) : (s.last?.deal ?? 0) - 1;
    }
    // Every decision starts from the smallest raise.
    const spot = `${s.deal}/${s.street}/${s.to_call}/${s.pot}`;
    if (spot !== this._spot) {
      this._spot = spot;
      this._amount = null;
    }
  }

  private _winners(): string {
    return this.state.last.results
      .filter((result: Result) => result.won > 0)
      .map((result: Result) => {
        const rank = result.rank ? ` (${this._rank(result.rank)})` : "";
        return `${this.seatName(result.seat)} +${result.won}${rank}`;
      })
      .join(", ");
  }

  private _rank(rank: string): string {
    return this.t(`hold_rank_${rank}` as GameStringKey);
  }

  private _board(cards: string[], best?: Set<string>): TemplateResult {
    return html`<div class="board">
      ${[0, 1, 2, 3, 4].map((index) =>
        cards[index]
          ? html`<div class=${best && !best.has(cards[index]) ? "dim" : ""}>${cardFace(cards[index], this.t)}</div>`
          : html`<div class="slot"></div>`,
      )}
    </div>`;
  }

  /** The finished deal: open cards, the hands shown and who won how much. */
  private _result(): TemplateResult {
    const last = this.state.last;
    const results: Result[] = [...last.results].sort((a: Result, b: Result) => b.won - a.won || b.change - a.change);
    const shown = results.some((result) => result.hand);
    const top = results[0].best;
    return html`<div class="card result">
      <div class="title">${this.t("hold_result", { n: last.deal })} · ${this.t("hold_pot", { n: last.pot })}</div>
      ${last.board.length ? this._board(last.board, top ? new Set(top) : undefined) : nothing}
      ${shown ? nothing : html`<div class="note">${this.t("hold_no_show")}</div>`}
      ${results.map(
        (result) => html`<div class="line ${result.won ? "winner" : ""}">
          <div class="who">
            <b class="name">${this.seatName(result.seat)}</b>
            <span class="muted">${result.rank ? this._rank(result.rank) : shown || !result.won ? this.t("hold_did_fold") : ""}</span>
          </div>
          <div class="pair">
            ${(result.hand ?? []).map(
              (card) =>
                html`<div class=${result.won && !result.best!.includes(card) ? "dim" : ""}>${cardFace(card, this.t)}</div>`,
            )}
          </div>
          <b class="change ${result.change > 0 ? "won" : result.change < 0 ? "lost" : ""}"
            >${result.change > 0 ? "+" : result.change < 0 ? "−" : ""}${Math.abs(result.change)}</b
          >
        </div>`,
      )}
      ${this.active
        ? html`<div class="row">
            <button class="btn primary" @click=${() => (this._seen = last.deal)}>${this.t("hold_continue")}</button>
          </div>`
        : nothing}
    </div>`;
  }

  private _seat(seat: number): TemplateResult {
    const s = this.state;
    const gone = s.left.includes(seat);
    const inDeal = this.active && s.in_deal[seat];
    const folded = s.folded.includes(seat);
    const did = s.did[seat];
    let state = "";
    if (this.active && !gone) {
      if (!inDeal) state = this.t("hold_state_broke");
      else if (folded) state = this.t("hold_did_fold");
      else if (!s.chips[seat]) state = this.t("hold_state_all_in");
      else if (did) state = this.t(`hold_did_${did}` as GameStringKey);
    }
    const on = this.active && s.current === seat;
    return html`<div class="player ${on ? "on" : ""} ${gone ? "gone" : ""} ${this.active && (!inDeal || folded) ? "off" : ""}">
      <div class="top">
        <span class="name">${this.seatName(seat)}</span>
        ${this.active && s.button === seat
          ? html`<span class="dealer" title=${this.t("hold_dealer")} aria-label=${this.t("hold_dealer")}>D</span>`
          : nothing}
      </div>
      <div class="top"><b>🪙 ${s.chips[seat]}</b>${inDeal && s.bets[seat] ? html`<span class="bet">${s.bets[seat]}</span>` : nothing}</div>
      <span class="muted did">${state}</span>
    </div>`;
  }

  /** Bring an amount to a whole step within what I may bet. */
  private _fit(amount: number): number {
    const { step, raise_from: low, raise_to: top } = this.state;
    return Math.max(low, Math.min(top, Math.round(amount / step) * step));
  }

  private _raise(): TemplateResult {
    const s = this.state;
    const amount = this._amount ?? s.raise_from;
    const mine = s.bets[this.seat!];
    const potBet = (part: number) => this._fit(mine + s.to_call + part * (s.pot + s.to_call));
    const presets: [GameStringKey, number][] = [
      ["hold_min", s.raise_from],
      ["hold_half", potBet(0.5)],
      ["hold_full", potBet(1)],
      ["hold_max", s.raise_to],
    ];
    const key = amount === s.raise_to ? "hold_all_in" : Math.max(...s.bets) ? "hold_raise" : "hold_bet";
    return html`<div class="card raise">
      ${s.raise_from < s.raise_to
        ? html`<div class="slide">
              <button class="btn" aria-label=${this.t("hold_less")} @click=${() => (this._amount = this._fit(amount - s.step))}>−</button>
              <input
                type="range"
                aria-label=${this.t("hold_amount")}
                min=${s.raise_from}
                max=${s.raise_to}
                step=${s.step}
                .value=${String(amount)}
                @input=${(ev: Event) => (this._amount = this._fit(Number((ev.target as HTMLInputElement).value)))}
              />
              <button class="btn" aria-label=${this.t("hold_more")} @click=${() => (this._amount = this._fit(amount + s.step))}>+</button>
            </div>
            <div class="presets">
              ${presets.map(
                ([name, value]) => html`<button
                  class="btn ${value === amount ? "on" : ""}"
                  aria-pressed=${value === amount ? "true" : "false"}
                  @click=${() => (this._amount = value)}
                >
                  ${this.t(name)}
                </button>`,
              )}
            </div>`
        : nothing}
      <button class="btn primary wide" @click=${() => this.move({ raise: amount })}>${this.t(key, { n: amount })}</button>
    </div>`;
  }

  private _turn(): TemplateResult {
    const s = this.state;
    const all = s.to_call > 0 && s.to_call === s.chips[this.seat!];
    return html`<div class="row main">
        ${s.to_call
          ? html`<button class="btn" @click=${() => this.move({ fold: true })}>${this.t("hold_fold")}</button>`
          : nothing}
        <button class="btn primary" @click=${() => this.move({ call: true })}>
          ${s.to_call ? this.t(all ? "hold_call_all" : "hold_call", { n: s.to_call }) : this.t("hold_check")}
        </button>
      </div>
      ${s.can_raise ? this._raise() : nothing}`;
  }

  private _own(): TemplateResult | typeof nothing {
    const s = this.state;
    if (this.seat === null || s.left.includes(this.seat)) return nothing;
    if (!s.hand.length) return html`<div class="note">${this.t("hold_broke_me")}</div>`;
    const folded = s.folded.includes(this.seat);
    return html`<div class="note">${folded ? this.t("hold_out") : html`${this.t("hold_hand")} · <b>${this._rank(s.rank)}</b>`}</div>
      <div class="own ${folded ? "dim" : ""}">${s.hand.map((card: string) => html`<div>${cardFace(card, this.t)}</div>`)}</div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    const seats = html`<div class="players">${s.chips.map((_: number, seat: number) => this._seat(seat))}</div>`;
    if (!this.active) return html`<div class="panel">${seats}${s.last ? this._result() : nothing}</div>`;
    if (s.last && s.last.deal > this._seen) return html`<div class="panel">${this._result()}</div>`;
    const vars = { n: s.deal, total: s.deals, small: s.blind / 2, big: s.blind };
    return html`<div class="panel">
      <div class="note">${this.t(s.deals ? "hold_deal" : "hold_deal_open", vars)}</div>
      ${seats}
      <div class="felt">
        ${s.board.length
          ? this._board(s.board)
          : html`<div class="board">${[0, 1, 2, 3, 4].map(() => html`<div class="back">${cardBack()}</div>`)}</div>`}
        <b>${this.t("hold_pot", { n: s.pot })}</b>
      </div>
      ${this._own()} ${this.myTurn ? this._turn() : nothing}
      ${s.last ? html`<div class="note">${this.t("hold_previous", { names: this._winners() })}</div>` : nothing}
    </div>`;
  }

  static styles = [
    boardStyles,
    cardStyles,
    css`
      .players {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(104px, 1fr));
        gap: 6px;
      }
      .player {
        min-width: 0;
        padding: 5px 9px;
        border-radius: 12px;
        border: 2px solid transparent;
        background: var(--fc-surface);
        font-size: 14px;
      }
      .player.on {
        border-color: var(--fc-accent);
      }
      .player.off {
        opacity: 0.55;
      }
      .player.gone .name {
        text-decoration: line-through;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        white-space: nowrap;
      }
      .top .name {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dealer {
        flex: none;
        width: 18px;
        height: 18px;
        line-height: 18px;
        border-radius: 50%;
        text-align: center;
        font-size: 11px;
        font-weight: 700;
        background: #f0b429;
        color: #1d2330;
      }
      .bet {
        padding: 0 7px;
        border-radius: 9px;
        font-size: 12px;
        font-weight: 700;
        background: var(--fc-accent);
        color: var(--fc-accent-fg);
      }
      .did {
        display: block;
        min-height: 16px;
        font-size: 12px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .felt {
        margin: 12px 0;
        padding: 12px 10px 8px;
        border-radius: 18px;
        text-align: center;
        background: #1f6b46;
        color: #fff;
      }
      .board {
        display: flex;
        justify-content: center;
        gap: 6px;
        margin-bottom: 8px;
      }
      .board > div {
        width: clamp(48px, 16.5vw, 78px);
      }
      .felt .back {
        opacity: 0.35;
      }
      .slot {
        aspect-ratio: 100 / 140;
        border-radius: 7px;
        border: 2px dashed rgba(255, 255, 255, 0.4);
      }
      .result .slot {
        border-color: var(--fc-divider);
      }
      .dim {
        opacity: 0.4;
      }
      .own {
        display: flex;
        justify-content: center;
        gap: 8px;
      }
      .own > div {
        width: clamp(70px, 21vw, 96px);
      }
      .main .btn {
        flex: 1;
        padding: 13px 10px;
      }
      .raise .btn {
        background: var(--fc-bg);
      }
      .raise .btn.primary {
        background: var(--fc-accent);
      }
      .slide {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .slide .btn {
        flex: none;
        width: 44px;
        height: 44px;
        padding: 0;
        border-radius: 50%;
        font-size: 20px;
      }
      .slide input {
        flex: 1;
        min-width: 0;
        height: 32px;
        accent-color: var(--fc-accent);
      }
      .presets {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 6px;
        margin: 8px 0;
      }
      .presets .btn {
        padding: 9px 2px;
        font-size: 13px;
        border: 2px solid transparent;
      }
      .presets .btn.on {
        border-color: var(--fc-accent);
      }
      .wide {
        width: 100%;
        padding: 13px 10px;
      }
      .title {
        font-weight: 600;
        margin-bottom: 10px;
      }
      .line {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 7px 4px;
        border-top: 1px solid var(--fc-divider);
      }
      .line .who {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        font-size: 14px;
      }
      .line .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .line .muted {
        font-size: 12px;
      }
      .pair {
        display: flex;
        gap: 4px;
      }
      .pair > div {
        width: 42px;
      }
      .change {
        min-width: 58px;
        text-align: right;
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

customElements.define("family-chat-board-holdem", HoldemBoard);
