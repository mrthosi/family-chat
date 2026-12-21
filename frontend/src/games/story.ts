import { css, html, nothing, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

interface Line {
  seat: number;
  text: string | null;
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

  private _finished(): TemplateResult {
    const s = this.state;
    const lines: Line[] = s.lines;
    return html`<div class="card story">
        <h3>${this.t("story_title")}</h3>
        <p class="opening">${s.opening}</p>
        ${lines.map(
          (line) => html`<p class="line">
            ${line.text}
            <span class="author">${this.seatName(line.seat)}</span>
          </p>`,
        )}
      </div>
      <div class="buttons center">
        <button class="btn" @click=${() => this._copy()}>
          ${this._copied ? this.t("story_copied") : this.t("story_copy")}
        </button>
      </div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    if (s.result) return html`<div class="panel">${this._finished()}</div>`;
    const upcoming: number[] = s.upcoming ?? [];
    return html`<div class="panel">
      <div class="center muted small">${this.t("story_written", { n: s.count, total: s.total })}</div>
      ${this.active && this.myTurn
        ? html`<div class="card">
              <div class="muted small">${this.t(s.first ? "story_first" : "story_continue")}</div>
              <p class="previous">${s.previous}</p>
            </div>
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
                <span class="muted small count">${this._text.length} / 300</span>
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
      .previous {
        font-size: 18px;
        font-style: italic;
        margin: 8px 0 2px;
        overflow-wrap: anywhere;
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
      .count {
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
      .author {
        display: inline-block;
        font-size: 11px;
        color: var(--fc-muted);
        padding: 0 6px;
        border-radius: 8px;
        background: var(--fc-bg);
        margin-left: 4px;
        white-space: nowrap;
      }
    `,
  ];
}

customElements.define("family-chat-board-story", StoryBoard);
