import { css, html, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

const EMOJI: Record<string, string> = { rock: "✊", paper: "✋", scissors: "✌️" };
const CHOICES = ["rock", "paper", "scissors"] as const;

class RpsBoard extends BoardElement {
  protected render(): TemplateResult {
    const picks: (string | null)[] = this.state.picks;
    const scores: number[] = this.state.scores;
    const history: [string, string, number | null][] = this.state.history;
    const me = this.seat;
    const other = me === null ? 1 : 1 - me;
    const mine = me === null ? null : picks[me];
    const needed = Math.floor(this.state.rounds / 2) + 1;
    return html`
      <div class="score">
        <span>${this.seatName(me ?? 0)}</span>
        <b>${this.t("score", { a: scores[me ?? 0], b: scores[other] })}</b>
        <span>${this.seatName(other)}</span>
      </div>
      <p class="note">${this.t("first_to", { n: needed })}</p>
      ${this.active && me !== null
        ? mine
          ? html`<p class="wait">
              ${this.t("you_chose", { choice: `${EMOJI[mine]} ${this.t(mine as (typeof CHOICES)[number])}`, name: this.seatName(other) })}
            </p>`
          : html`<p class="prompt">${this.t("choose")}</p>
              <div class="choices">
                ${CHOICES.map(
                  (choice) => html`<button @click=${() => this.move({ choice })}>
                    <span>${EMOJI[choice]}</span>${this.t(choice)}
                  </button>`,
                )}
              </div>
              ${picks[other] ? html`<p class="note">${this.t("they_chose", { name: this.seatName(other) })}</p>` : ""}`
        : ""}
      <ol class="history">
        ${[...history].reverse().map(
          (round, index) => html`<li class=${round[2] === null ? "tie" : round[2] === me ? "won" : "lost"}>
            <span>${this.t("round", { n: history.length - index })}</span>
            <span class="pair">${EMOJI[round[me ?? 0] as string]} – ${EMOJI[round[other] as string]}</span>
            <span>${round[2] === null ? this.t("tie") : this.seatName(round[2])}</span>
          </li>`,
        )}
      </ol>
    `;
  }

  static styles = [
    boardStyles,
    css`
      .score {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 16px;
        font-size: 16px;
      }
      .score b {
        font-size: 32px;
      }
      .prompt,
      .wait {
        text-align: center;
        font-size: 16px;
        margin: 16px 0 8px;
      }
      .choices {
        display: flex;
        justify-content: center;
        gap: 12px;
      }
      .choices button {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        width: 92px;
        padding: 12px 0;
        border-radius: 16px;
        background: var(--fc-surface);
        font-size: 14px;
      }
      .choices button span {
        font-size: 44px;
        line-height: 1;
      }
      .choices button:active {
        transform: scale(0.95);
      }
      .history {
        list-style: none;
        padding: 0;
        margin: 20px auto 0;
        max-width: 360px;
      }
      .history li {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        gap: 8px;
        padding: 8px 4px;
        border-bottom: 1px solid var(--fc-divider);
        font-size: 14px;
      }
      .history .pair {
        font-size: 20px;
        text-align: center;
      }
      .history li span:last-child {
        text-align: right;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .history .won span:last-child {
        color: var(--fc-accent);
        font-weight: 600;
      }
      .history .tie span:last-child {
        color: var(--fc-muted);
      }
    `,
  ];
}

customElements.define("family-chat-board-rps", RpsBoard);
