import { css, html, nothing, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";
import type { GameStringKey } from "./strings";

interface Line {
  seat: number;
  text: string | null;
  word?: string | null;
}

/** Whether a sentence contains its secret word (case and accents ignored). */
function uses(text: string, word: string): boolean {
  const plain = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  return plain(text).includes(plain(word));
}

class StoryBoard extends BoardElement {
  static properties = { ...BoardElement.properties, _text: { state: true }, _copied: { state: true } };
  private _text = "";
  private _copied = false;

  private _send(): void {
    const text = this._text.trim();
    if (!text) return;
    this._text = "";
    this.move({ text });
  }

  private _storyText(): string {
    const s = this.state;
    const lines: Line[] = s.lines;
    return [s.opening, ...lines.map((line) => line.text ?? "")].join(" ");
  }

  private async _copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this._storyText());
      this._copied = true;
      setTimeout(() => (this._copied = false), 2000);
    } catch {
      // Clipboard not allowed here: nothing to do.
    }
  }

  private _genre(): TemplateResult | typeof nothing {
    const genre: string | undefined = this.state.genre;
    if (!genre || genre === "any") return nothing;
    return html`<span class="genre">${this.t(`genre_${genre}` as GameStringKey)}</span>`;
  }

  /** The whole story; while voting the lines are buttons. */
  private _story(voting: boolean): TemplateResult {
    const s = this.state;
    const lines: Line[] = s.lines;
    const votes: Record<string, number> = s.votes ?? {};
    const mine = this.seat === null ? undefined : votes[String(this.seat)];
    const canVote = voting && this.myTurn;
    const counts = new Map<number, number>();
    if (s.result) for (const index of Object.values(votes)) counts.set(index, (counts.get(index) ?? 0) + 1);
    return html`<div class="card story">
      <h3>${this.t("story_title")} ${this._genre()}</h3>
      <p class="opening">${s.opening}</p>
      ${lines.map((line, index) => {
        const own = line.seat === this.seat;
        const word = line.word
          ? html`<span class="word ${uses(line.text ?? "", line.word) ? "used" : ""}">🔑 ${line.word}</span>`
          : nothing;
        const count = counts.get(index);
        const meta = html`<span class="author">${this.seatName(line.seat)}</span>${word}${count
            ? html`<span class="count">⭐ ${this.t("story_votes", { n: count })}</span>`
            : nothing}`;
        return voting
          ? html`<button
              class="line vote ${mine === index ? "picked" : ""}"
              ?disabled=${!canVote || own}
              @click=${() => this.move({ vote: index })}
            >
              ${line.text} ${meta}
            </button>`
          : html`<p class="line">${line.text} ${meta}</p>`;
      })}
    </div>`;
  }

  private _voting(): TemplateResult {
    const s = this.state;
    const waiting = this.players
      .map((_, seat) => seat)
      .filter((seat) => !s.left.includes(seat) && s.votes?.[String(seat)] === undefined && seat !== this.seat);
    return html`<div class="panel">
      <div class="center note-strong">
        ${this.myTurn
          ? this.t("story_vote")
          : this.t("story_voted", { names: waiting.map((seat) => this.seatName(seat)).join(", ") })}
      </div>
      ${this._story(true)}
    </div>`;
  }

  private _finished(): TemplateResult {
    const s = this.state;
    const voted = Object.keys(s.votes ?? {}).length > 0;
    return html`<div class="panel">
      ${this._story(false)}
      <div class="buttons center">
        <button class="btn" @click=${() => this._copy()}>
          ${this._copied ? this.t("story_copied") : this.t("story_copy")}
        </button>
      </div>
      ${voted && s.scores ? this.scoreboard(s.scores, s.left) : nothing}
    </div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    if (s.result) return this._finished();
    if (s.phase === "vote") return this._voting();
    const upcoming: number[] = s.upcoming ?? [];
    return html`<div class="panel">
      <div class="center muted small">${this._genre()} ${this.t("story_written", { n: s.count, total: s.total })}</div>
      ${this.active && this.myTurn
        ? html`<div class="card">
              <div class="muted small">${this.t(s.first ? "story_first" : "story_continue")}</div>
              <p class="previous">${s.previous}</p>
            </div>
            ${s.word
              ? html`<div class="card secret">
                  <b>🔑 ${this.t("story_word", { word: s.word })}</b>
                  <div class="muted small">${this.t("story_word_hint")}</div>
                </div>`
              : nothing}
            <form class="compose" @submit=${(ev: Event) => ev.preventDefault()}>
              <textarea
                rows="3"
                maxlength="300"
                .value=${this._text}
                placeholder=${this.t("story_placeholder")}
                @input=${(ev: Event) => (this._text = (ev.target as HTMLTextAreaElement).value)}
                @keydown=${(ev: KeyboardEvent) => {
                  if (ev.key === "Enter" && !ev.shiftKey) {
                    ev.preventDefault();
                    this._send();
                  }
                }}
              ></textarea>
              <div class="buttons">
                <span class="muted small count-chars">${this._text.length} / 300</span>
                <button class="btn primary" type="button" ?disabled=${!this._text.trim()} @click=${() => this._send()}>
                  ${this.t("story_send")}
                </button>
              </div>
            </form>`
        : this.active
          ? html`<div class="card center waiting">
              <div class="pen">✍️</div>
              <div>${this.t("story_waiting", { name: this.seatName(s.writer) })}</div>
              ${upcoming.length
                ? html`<div class="muted small">
                    ${this.t("story_next", { names: upcoming.map((seat) => this.seatName(seat)).join(", ") })}
                  </div>`
                : nothing}
            </div>`
          : nothing}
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
      .note-strong {
        font-weight: 600;
        margin: 4px 0 8px;
      }
      .genre {
        display: inline-block;
        font-size: 12px;
        font-weight: 600;
        padding: 1px 8px;
        border-radius: 10px;
        background: var(--fc-accent);
        color: var(--fc-accent-fg);
        vertical-align: middle;
      }
      .previous {
        font-size: 18px;
        font-style: italic;
        margin: 8px 0 2px;
        overflow-wrap: anywhere;
      }
      .secret {
        border: 2px dashed var(--fc-accent);
      }
      .compose {
        margin: 12px 0;
      }
      textarea {
        width: 100%;
        padding: 10px 12px;
        font: inherit;
        border-radius: 10px;
        border: 1px solid var(--fc-divider);
        background: var(--fc-surface);
        color: var(--fc-text);
        resize: vertical;
      }
      .buttons {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 8px;
      }
      .buttons.center {
        justify-content: center;
      }
      .count-chars {
        margin-right: auto;
      }
      .waiting {
        padding: 18px 14px;
      }
      .pen {
        font-size: 28px;
        margin-bottom: 6px;
      }
      .story h3 {
        margin: 2px 0 10px;
        text-align: center;
      }
      .story p {
        margin: 0 0 10px;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }
      .opening {
        font-style: italic;
        color: var(--fc-muted);
      }
      .line.vote {
        display: block;
        width: 100%;
        text-align: left;
        line-height: 1.5;
        padding: 8px 10px;
        margin: 0 0 8px;
        border-radius: 10px;
        border: 2px solid var(--fc-divider);
        background: var(--fc-bg);
        overflow-wrap: anywhere;
      }
      .line.vote[disabled] {
        opacity: 0.75;
        cursor: default;
      }
      .line.vote.picked {
        border-color: var(--fc-accent);
        opacity: 1;
      }
      .author,
      .word,
      .count {
        display: inline-block;
        font-size: 11px;
        color: var(--fc-muted);
        padding: 0 6px;
        border-radius: 8px;
        background: var(--fc-bg);
        margin-left: 4px;
        white-space: nowrap;
      }
      .line.vote .author,
      .line.vote .word {
        background: var(--fc-surface);
      }
      .word.used {
        color: var(--fc-accent);
        font-weight: 600;
      }
      .count {
        color: #b7791f;
        font-weight: 600;
      }
    `,
  ];
}

customElements.define("family-chat-board-story", StoryBoard);
