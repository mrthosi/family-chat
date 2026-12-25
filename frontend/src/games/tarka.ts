import { css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { cardStyles } from "./card-styles";
import { BoardElement, boardStyles } from "./common";
import type { GameStringKey } from "./strings";
import { COLOURS, cardBack, cardFace, cardName, colourSign } from "./tarka-cards";

interface LogEntry {
  seat: number;
  kind: "play" | "wild" | "draw" | "missed" | "call" | "forgot" | "back";
  card?: string;
  colour?: string;
  n?: number;
}

class TarkaBoard extends BoardElement {
  static properties = { ...BoardElement.properties, _call: { state: true }, _wild: { state: true } };
  /** "Tarka!" was tapped for the next card. */
  private _call = false;
  /** The wild card whose colour is being chosen. */
  private _wild: string | null = null;

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("state")) {
      if (!this.myTurn || this.state?.hand?.length !== 2) this._call = false;
      if (!this.myTurn || !this.state?.playable?.includes(this._wild)) this._wild = null;
    }
  }

  private _colourName(colour: string): string {
    return this.t(`tarka_${colour}` as GameStringKey);
  }

  private _play(card: string, colour?: string): void {
    if (card[0] === "w" && !colour) {
      this._wild = card;
      return;
    }
    this._wild = null;
    this.move({ card, call: this._call, ...(colour ? { colour } : {}) });
  }

  private _logLine(entry: LogEntry): TemplateResult {
    return html`<div>
      ${this.t(`tarka_log_${entry.kind}` as GameStringKey, {
        name: this.seatName(entry.seat),
        card: entry.card ? cardName(entry.card, this.t) : "",
        colour: entry.colour ? this._colourName(entry.colour) : "",
        n: entry.n ?? 0,
      })}
    </div>`;
  }

  /** The result of the deal before and the scores, when playing for points. */
  private _scores(): TemplateResult | typeof nothing {
    const s = this.state;
    if (!s.target) return nothing;
    return html`${s.last
        ? html`<div class="card note">
            ${s.last.winner === null
              ? this.t("tarka_result_none", { n: s.last.deal })
              : this.t("tarka_result", { n: s.last.deal, name: this.seatName(s.last.winner), points: s.last.points })}
          </div>`
        : nothing}
      ${this.scoreboard(s.scores, s.left)}`;
  }

  private _hint(): string {
    const s = this.state;
    if (s.out !== null) return this.t("tarka_hint_back", { name: this.seatName(s.out) });
    if (s.penalty) return this.t("tarka_hint_penalty", { n: s.penalty });
    return s.drawn ? this.t("tarka_hint_drawn") : "";
  }

  private _actions(): TemplateResult {
    const s = this.state;
    const callable = s.hand.length === 2 && s.playable.length > 0;
    const passing = s.out !== null || s.drawn;
    return html`<div class="note">${this._hint()}</div>
      <div class="row">
        ${callable
          ? html`<button
              class="btn call ${this._call ? "primary" : ""}"
              aria-pressed=${this._call ? "true" : "false"}
              @click=${() => (this._call = !this._call)}
            >
              📣 ${this.t("tarka_call")}${this._call ? " ✓" : ""}
            </button>`
          : nothing}
        <button
          class="btn ${s.playable.length ? "" : "primary"}"
          @click=${() => this.move(passing ? { pass: true } : { draw: true })}
        >
          ${s.out !== null
            ? this.t("tarka_let_go")
            : s.drawn
              ? this.t("tarka_keep")
              : this.t("tarka_draw", { n: s.penalty || 1 })}
        </button>
      </div>
      ${callable && !this._call ? html`<div class="note">${this.t("tarka_call_hint")}</div>` : nothing}`;
  }

  private _hand(): TemplateResult {
    const s = this.state;
    const hand: string[] = s.hand;
    // Only one of two equal cards is the one just drawn.
    const drawnAt = s.drawn ? hand.indexOf(s.drawn) : -1;
    return html`<div class="hand ${hand.length > 8 ? "many" : ""}">
      ${hand.map((card, index) => {
        const can = this.myTurn && s.playable.includes(card) && (drawnAt < 0 || index === drawnAt);
        return html`<button class="${can ? "can" : this.myTurn ? "no" : ""}" ?disabled=${!can} @click=${() => this._play(card)}>
          ${cardFace(card, this.t)}
        </button>`;
      })}
    </div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    const turn = this.active ? s.order[s.turn] : -1;
    return html`<div class="panel">
      ${s.target ? html`<div class="note">${this.t("tarka_deal", { n: s.deal, target: s.target })}</div>` : nothing}
      <div class="seats">
        <span class="dir" role="img" aria-label=${this.t("tarka_dir")} title=${this.t("tarka_dir")}>${s.dir > 0 ? "→" : "←"}</span>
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
        <div class="stack">${cardFace(s.top, this.t, s.top[0] === "w" ? s.colour : undefined)}</div>
      </div>
      ${this.active && !s.penalty
        ? html`<div class="row colour">
            ${this.t("tarka_colour")} ${colourSign(s.colour)} <b>${this._colourName(s.colour)}</b>
          </div>`
        : nothing}
      <div class="log">${(s.log as LogEntry[]).slice(-4).map((entry) => this._logLine(entry))}</div>
      ${this._wild
        ? html`<div class="card">
            <div class="note">${this.t("tarka_pick")}</div>
            <div class="row">
              ${COLOURS.map(
                (colour) => html`<button class="btn colour-btn" @click=${() => this._play(this._wild!, colour)}>
                  ${colourSign(colour, 38)}<span>${this._colourName(colour)}</span>
                </button>`,
              )}
            </div>
            <div class="row"><button class="btn" @click=${() => (this._wild = null)}>${this.t("cancel")}</button></div>
          </div>`
        : this.myTurn
          ? this._actions()
          : nothing}
      ${this.seat === null ? nothing : this._hand()} ${this._scores()}
    </div>`;
  }

  static styles = [
    boardStyles,
    cardStyles,
    css`
      .dir {
        align-self: center;
        font-size: 20px;
        font-weight: 700;
        color: var(--fc-accent);
      }
      .log {
        min-height: 72px;
        text-align: center;
        font-size: 13px;
        line-height: 18px;
        color: var(--fc-muted);
      }
      .log div:last-child {
        color: var(--fc-text);
      }
      .colour {
        font-size: 16px;
      }
      .colour-btn {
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

customElements.define("family-chat-board-tarka", TarkaBoard);
