import { css, html, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

interface Done {
  word: string;
  hint: string | null;
  solved_by: number | null;
}

class WordGuessBoard extends BoardElement {
  static properties = { ...BoardElement.properties, _guess: { state: true } };
  private _guess = "";

  private _word(pattern: (string | null)[]): TemplateResult {
    // Keep each word together so a line break only falls between words.
    const words: (string | null)[][] = [[]];
    for (const ch of pattern) {
      if (ch === " ") words.push([]);
      else words[words.length - 1].push(ch);
    }
    return html`<div class="word">
      ${words.map(
        (letters) => html`<span class="w">${letters.map(
          (ch) => html`<span class="tile ${ch === "-" ? "sep" : ""}">${ch ?? ""}</span>`,
        )}</span>`,
      )}
    </div>`;
  }

  private _submitWord(): void {
    const word = this._guess.trim();
    if (!word) return;
    this._guess = "";
    this.move({ word });
  }

  protected render(): TemplateResult {
    const s = this.state;
    const history: Done[] = s.history;
    const scores: number[] = s.scores;
    const guessed: string[] = s.guessed;
    const pattern: (string | null)[] | null = s.pattern;
    const seats: number[] = s.order;
    const livesLeft = s.lives - s.wrong;
    const found = new Set(pattern?.filter((ch): ch is string => !!ch));
    const last = s.last;
    return html`<div class="panel">
      ${pattern && this.active
        ? html`<div class="muted small center">
              ${s.total > 1 ? this.t("word_of", { n: s.round + 1, total: s.total }) : ""}
            </div>
            ${s.hint ? html`<div class="center hint">${this.t("hint", { hint: s.hint })}</div>` : ""}
            ${s.word ? html`<div class="center muted">${this.t("your_word", { word: s.word })}</div>` : ""}
            ${this._word(pattern)}
            <div class="center lives" aria-label=${this.t("lives_left", { n: livesLeft })}>
              ${"❤️".repeat(Math.max(livesLeft, 0))}${"🖤".repeat(Math.min(s.wrong, s.lives))}
            </div>
            ${last
              ? html`<div class="center small ${last.hit ? "hit" : "miss"}">
                  ${last.letter
                    ? this.t("last_letter", { name: this.seatName(last.seat), letter: last.letter })
                    : this.t("last_word", { name: this.seatName(last.seat), word: last.word })}
                  ${last.hit ? "✓" : "✗"}
                </div>`
              : ""}
            <div class="keys">
              ${[...s.alphabet].map((letter: string) => {
                const used = guessed.includes(letter);
                return html`<button
                  class="key ${used ? (found.has(letter) ? "hit" : "miss") : ""}"
                  ?disabled=${used || !this.myTurn}
                  @click=${() => this.move({ letter })}
                >
                  ${letter}
                </button>`;
              })}
            </div>
            ${this.myTurn
              ? html`<form
                  class="solve"
                  @submit=${(ev: Event) => {
                    ev.preventDefault();
                    this._submitWord();
                  }}
                >
                  <input
                    type="text"
                    maxlength="60"
                    autocomplete="off"
                    .value=${this._guess}
                    placeholder=${this.t("guess_word")}
                    @input=${(ev: Event) => (this._guess = (ev.target as HTMLInputElement).value)}
                  />
                  <button class="btn primary" type="submit">${this.t("guess")}</button>
                </form>`
              : ""}`
        : ""}
      ${history.length
        ? html`<div class="done">
            ${history.map(
              (item) => html`<div class="card row">
                <b>${item.word}</b>
                <span class="muted">
                  ${item.solved_by === null
                    ? this.t("not_solved")
                    : this.t("solved_by", { name: this.seatName(item.solved_by) })}
                </span>
              </div>`,
            )}
          </div>`
        : ""}
      ${!this.active && pattern && s.word ? html`<div class="card row"><b>${s.word}</b></div>` : ""}
      ${this.scoreboard(scores, s.left, seats)}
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
      .hint {
        margin: 4px 0;
      }
      .word {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px 14px;
        margin: 14px 0 10px;
      }
      .w {
        display: flex;
        gap: 4px;
      }
      .tile {
        width: clamp(20px, 7vw, 32px);
        height: clamp(28px, 9vw, 40px);
        border-bottom: 3px solid var(--fc-text);
        display: flex;
        align-items: flex-end;
        justify-content: center;
        font-size: clamp(16px, 5.5vw, 24px);
        font-weight: 700;
      }
      .tile.sep {
        border-bottom-color: transparent;
      }
      .lives {
        font-size: 16px;
        letter-spacing: 1px;
        margin-bottom: 6px;
        overflow-wrap: anywhere;
      }
      .hit {
        color: var(--fc-accent);
      }
      .miss {
        color: var(--fc-muted);
      }
      .keys {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(36px, 1fr));
        gap: 5px;
        margin: 12px 0;
      }
      .key {
        height: 40px;
        border-radius: 8px;
        background: var(--fc-surface);
        font-weight: 600;
        font-size: 16px;
      }
      .key[disabled] {
        cursor: default;
        opacity: 0.85;
      }
      .key:not([disabled]):active {
        transform: scale(0.94);
      }
      .key.hit {
        background: var(--fc-accent);
        color: var(--fc-accent-fg);
      }
      .key.miss {
        opacity: 0.35;
      }
      .key:disabled:not(.hit):not(.miss) {
        opacity: 0.6;
      }
      .solve {
        display: flex;
        gap: 8px;
      }
      .solve .btn {
        flex: none;
      }
      .row {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
    `,
  ];
}

customElements.define("family-chat-board-wordguess", WordGuessBoard);
