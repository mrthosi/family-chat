import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { html as staticHtml, unsafeStatic } from "lit/static-html.js";
import { loadChunk } from "../chunk";
import type { GameView } from "../types";
import { gameRules } from "./rules";
import { gameTranslator, type GameStringKey, type GameTranslate } from "./strings";

// Each board is its own file, loaded the first time that game is opened.
const BOARDS: Record<string, () => Promise<unknown>> = {
  tictactoe: () => import("./tictactoe"),
  connect4: () => import("./connect4"),
  reversi: () => import("./reversi"),
  battleship: () => import("./battleship"),
  dots: () => import("./dots"),
  chess: () => import("./chess"),
  rps: () => import("./rps"),
  quiz: () => import("./quiz"),
  wordguess: () => import("./wordguess"),
  dice: () => import("./dice"),
  whoami: () => import("./whoami"),
  sketch: () => import("./sketch"),
  story: () => import("./story"),
  teamquiz: () => import("./teamquiz"),
  spy: () => import("./spy"),
  charades: () => import("./charades"),
  makao: () => import("./makao"),
  zsir: () => import("./zsir"),
  huszonegy: () => import("./huszonegy"),
  blackjack: () => import("./blackjack"),
  romi: () => import("./romi"),
  tarka: () => import("./tarka"),
  holdem: () => import("./holdem"),
};

const BACK = "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z";
const HELP =
  "M15.07,11.25L14.17,12.17C13.45,12.89 13,13.5 13,15H11V14.5C11,13.39 11.45,12.39 12.17,11.67L13.41,10.41C13.78,10.05 14,9.55 14,9C14,7.89 13.1,7 12,7A2,2 0 0,0 10,9H8A4,4 0 0,1 12,5A4,4 0 0,1 16,9C16,9.88 15.64,10.67 15.07,11.25M13,19H11V17H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12C22,6.47 17.5,2 12,2Z";

/** Full-screen game: header, status, the board and the game actions. */
export class FamilyChatGame extends LitElement {
  static properties = {
    game: { attribute: false },
    me: { attribute: false },
    language: { attribute: false },
    gameTitle: { attribute: false },
    drawOffers: { attribute: false },
    nameOf: { attribute: false },
    _loaded: { state: true },
    _rules: { state: true },
  };

  game!: GameView;
  me = "";
  language = "en";
  gameTitle = "";
  drawOffers = false;
  nameOf: (userId: string) => string = (u) => u;
  private _loaded = new Set<string>();
  private _rules = false;
  private _t: GameTranslate = gameTranslator("en");

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("language")) this._t = gameTranslator(this.language);
    const type = this.game?.type;
    if (type && !this._loaded.has(type) && BOARDS[type]) {
      void loadChunk(BOARDS[type]).then(() => (this._loaded = new Set([...this._loaded, type])));
    }
  }

  private _emit(action: string, move?: Record<string, unknown>): void {
    this.dispatchEvent(new CustomEvent("game-action", { detail: { action, move }, bubbles: true, composed: true }));
  }

  private _status(): string {
    const g = this.game;
    const t = this._t;
    const other = g.players.find((p) => p !== this.me) ?? g.invited_by;
    switch (g.status) {
      case "invited":
        return g.invited_by === this.me
          ? t("waiting", { name: this.nameOf(other) })
          : t("invited", { name: this.nameOf(g.invited_by) });
      case "declined":
        return t("declined");
      case "cancelled":
        return t("cancelled");
      case "finished": {
        const result =
          g.players.length === 1
            ? t("solo_over")
            : g.reason === "story"
              ? t("story_done")
              : g.winners && g.winners.length > 1
                ? g.winners.includes(this.me)
                  ? t("you_won")
                  : t("they_won", { name: g.winners.map((u) => this.nameOf(u)).join(", ") })
              : !g.winner
              ? t("draw")
              : g.winner === this.me
                ? t("you_won")
                : t("they_won", { name: this.nameOf(g.winner) });
        const reason = g.reason ? t(`reason_${g.reason}` as GameStringKey) : "";
        return reason && !reason.startsWith("reason_") ? `${result} · ${reason}` : result;
      }
      default:
        if (g.turn.includes(this.me)) return t("your_turn");
        if (g.turn.length > 1) return t("waiting_for", { names: g.turn.map((u) => this.nameOf(u)).join(", ") });
        return t("their_turn", { name: this.nameOf(g.turn[0] ?? other) });
    }
  }

  private _actions(): TemplateResult | typeof nothing {
    const g = this.game;
    const t = this._t;
    const seated = g.seat !== null;
    if (g.status === "invited") {
      if (g.invited_by === this.me) {
        return html`<button class="btn" @click=${() => this._emit("cancel")}>${t("cancel")}</button>`;
      }
      return nothing;
    }
    if (g.status === "finished") {
      return seated ? html`<button class="btn primary" @click=${() => this._emit("rematch")}>${t("rematch")}</button>` : nothing;
    }
    if (g.status !== "active" || !seated) return nothing;
    let draw: TemplateResult | typeof nothing = nothing;
    if (this.drawOffers) {
      if (g.draw_offer && g.draw_offer !== this.me) {
        draw = html`<div class="offer">
          <span>${t("draw_offered_by", { name: this.nameOf(g.draw_offer) })}</span>
          <button class="btn" @click=${() => this._emit("draw_decline")}>${t("decline_draw")}</button>
          <button class="btn primary" @click=${() => this._emit("draw_accept")}>${t("accept_draw")}</button>
        </div>`;
      } else if (g.draw_offer === this.me) {
        draw = html`<span class="muted">${t("draw_offered")}</span>`;
      } else {
        draw = html`<button class="btn" @click=${() => this._emit("draw_offer")}>${t("offer_draw")}</button>`;
      }
    }
    if (g.lobby) {
      // Group games: the host may stop waiting for someone; anyone may quit.
      const skip =
        g.seat === 0 && g.turn.length && !g.turn.includes(this.me)
          ? html`<button
              class="btn"
              @click=${() => {
                const names = g.turn.map((u) => this.nameOf(u)).join(", ");
                if (window.confirm(t("confirm_skip", { names }))) this._emit("move", { skip: true });
              }}
            >
              ${t("skip")}
            </button>`
          : nothing;
      return html`${skip}
        <button
          class="btn danger"
          @click=${() => {
            if (window.confirm(t("confirm_quit"))) this._emit("resign");
          }}
        >
          ${t("quit")}
        </button>`;
    }
    return html`${draw}
      <button
        class="btn danger"
        @click=${() => {
          if (window.confirm(t("confirm_resign"))) this._emit("resign");
        }}
      >
        ${t("resign")}
      </button>`;
  }

  private _board(): TemplateResult {
    const g = this.game;
    if (!g.state) return html``;
    if (!this._loaded.has(g.type)) return html`<div class="loading">…</div>`;
    const tag = unsafeStatic(`family-chat-board-${g.type}`);
    return staticHtml`<${tag}
      .gameId=${g.id}
      .state=${g.state}
      .seat=${g.seat}
      .myTurn=${g.status === "active" && g.turn.includes(this.me)}
      .active=${g.status === "active"}
      .players=${g.players}
      .t=${this._t}
      .nameOf=${this.nameOf}
      @board-move=${(ev: CustomEvent<Record<string, unknown>>) => this._emit("move", ev.detail)}
    ></${tag}>`;
  }

  private _rulesSheet(): TemplateResult {
    const [goal, ...rest] = gameRules(this.game.type, this.language);
    return html`<section class="rules" role="region" aria-label=${this._t("rules")}>
      <div class="rules-head">
        <b>${this._t("rules")}</b>
        <button class="btn" @click=${() => (this._rules = false)}>${this._t("close")}</button>
      </div>
      <p class="goal">${goal}</p>
      <ul>
        ${rest.map((line) => html`<li>${line}</li>`)}
      </ul>
    </section>`;
  }

  protected render(): TemplateResult {
    const g = this.game;
    const myTurn = g.status === "active" && g.turn.includes(this.me);
    return html`
      <header>
        <button class="icon-btn" @click=${() => this._emit("close")} aria-label=${this._t("back")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${BACK}></path></svg>
        </button>
        <h1>${this.gameTitle}</h1>
        <button
          class="icon-btn help ${this._rules ? "on" : ""}"
          @click=${() => (this._rules = !this._rules)}
          aria-label=${this._t("rules")}
          aria-expanded=${this._rules ? "true" : "false"}
          title=${this._t("rules")}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${HELP}></path></svg>
        </button>
      </header>
      ${this._rules ? this._rulesSheet() : nothing}
      <main>
        <div class="status ${myTurn ? "mine" : ""}">${this._status()}</div>
        ${this._board()}
        <div class="actions">${this._actions()}</div>
      </main>
    `;
  }

  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      color: var(--fc-text);
      font-family: var(--fc-font);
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
    header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      padding-top: max(8px, env(safe-area-inset-top));
      background: var(--fc-header-bg);
      color: var(--fc-header-fg);
      border-bottom: 1px solid var(--fc-divider);
    }
    header h1 {
      font-size: 18px;
      margin: 0;
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .help {
      opacity: 0.8;
    }
    .help.on {
      opacity: 1;
      background: rgba(127, 127, 127, 0.2);
    }
    .rules {
      max-height: 55%;
      overflow-y: auto;
      padding: 10px 16px 12px;
      background: var(--fc-surface);
      border-bottom: 1px solid var(--fc-divider);
      font-size: 14px;
      line-height: 1.45;
    }
    .rules-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .rules-head .btn {
      padding: 5px 14px;
      background: var(--fc-bg);
    }
    .rules .goal {
      font-weight: 600;
      margin: 8px 0 6px;
    }
    .rules ul {
      margin: 0;
      padding-left: 20px;
    }
    .rules li {
      margin: 3px 0;
    }
    .icon-btn {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
    }
    .icon-btn svg {
      width: 24px;
      height: 24px;
      fill: currentColor;
    }
    main {
      flex: 1;
      overflow-y: auto;
      padding: 12px 12px max(16px, env(safe-area-inset-bottom));
    }
    .status {
      text-align: center;
      font-size: 17px;
      font-weight: 600;
      margin: 4px 0 12px;
      min-height: 24px;
    }
    .status.mine {
      color: var(--fc-accent);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 8px;
      margin-top: 18px;
    }
    .offer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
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
    .btn.danger {
      color: var(--fc-danger);
    }
    .muted {
      color: var(--fc-muted);
    }
    .loading {
      text-align: center;
      padding: 40px;
      color: var(--fc-muted);
    }
  `;
}

if (!customElements.get("family-chat-game")) customElements.define("family-chat-game", FamilyChatGame);
