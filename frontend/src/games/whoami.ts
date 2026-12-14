import { css, html, nothing, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";
import type { GameStringKey } from "./strings";

interface Entry {
  seat: number;
  kind: "ask" | "guess";
  text: string;
  answer?: string;
}

const ASK_ANSWERS = ["yes", "no", "maybe", "correct"];
const GUESS_ANSWERS = ["correct", "wrong"];

class WhoAmIBoard extends BoardElement {
  static properties = { ...BoardElement.properties, _text: { state: true } };
  private _text = "";

  private _send(kind: "ask" | "guess"): void {
    const text = this._text.trim();
    if (!text) return;
    this._text = "";
    this.move({ [kind]: text });
  }

  private _entry(entry: Entry): TemplateResult {
    return html`<li class=${entry.answer ?? ""}>
      <div class="who">
        ${this.seatName(entry.seat)}${entry.kind === "guess" ? html` <span class="tag">${this.t("guess_tag")}</span>` : ""}
      </div>
      <div class="q">${entry.text}</div>
      ${entry.answer ? html`<span class="a">${this.t(`ans_${entry.answer}` as GameStringKey)}</span>` : nothing}
    </li>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    const log: Entry[] = s.log;
    const pending: Entry | null = s.pending;
    const host = this.seat === 0;
    return html`<div class="panel">
      ${s.secret
        ? html`<div class="card center secret">
            ${this.active && host ? this.t("your_secret", { secret: s.secret }) : this.t("secret_was", { secret: s.secret })}
          </div>`
        : nothing}
      ${s.hint ? html`<div class="center">${this.t("hint", { hint: s.hint })}</div>` : nothing}
      <div class="center muted small">${this.t("questions_left", { n: s.asked, limit: s.limit })}</div>
      ${this.active && pending
        ? host
          ? html`<div class="card ask">
              <div class="muted small">
                ${this.t(pending.kind === "guess" ? "answer_guess" : "answer_it", { name: this.seatName(pending.seat) })}
              </div>
              <div class="q big">${pending.text}</div>
              <div class="buttons">
                ${(pending.kind === "guess" ? GUESS_ANSWERS : ASK_ANSWERS).map(
                  (answer) => html`<button
                    class="btn ${answer === "correct" ? "primary" : ""}"
                    @click=${() => this.move({ answer })}
                  >
                    ${this.t(`ans_${answer}` as GameStringKey)}
                  </button>`,
                )}
              </div>
            </div>`
          : html`<div class="card ask">
              <div class="muted small">${this.seatName(pending.seat)}</div>
              <div class="q big">${pending.text}</div>
              <div class="muted small">${this.t("waiting_host", { name: this.seatName(0) })}</div>
            </div>`
        : nothing}
      ${this.active && this.myTurn && !host
        ? html`<form class="compose" @submit=${(ev: Event) => ev.preventDefault()}>
            <input
              type="text"
              maxlength="200"
              autocomplete="off"
              .value=${this._text}
              placeholder=${this.t("ask_placeholder")}
              @input=${(ev: Event) => (this._text = (ev.target as HTMLInputElement).value)}
              @keydown=${(ev: KeyboardEvent) => ev.key === "Enter" && this._send("ask")}
            />
            <div class="buttons">
              <button class="btn" type="button" @click=${() => this._send("guess")}>${this.t("make_guess")}</button>
              <button class="btn primary" type="button" @click=${() => this._send("ask")}>${this.t("ask")}</button>
            </div>
          </form>`
        : nothing}
      <ol class="log">
        ${[...log].reverse().map((entry) => this._entry(entry))}
      </ol>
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
      .secret {
        font-weight: 600;
        overflow-wrap: anywhere;
      }
      .q {
        overflow-wrap: anywhere;
      }
      .q.big {
        font-size: 18px;
        font-weight: 600;
        margin: 6px 0 10px;
      }
      .buttons {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 8px;
      }
      .ask .buttons .btn {
        background: var(--fc-bg);
      }
      .ask .buttons .btn.primary {
        background: var(--fc-accent);
      }
      .compose {
        margin: 12px 0;
      }
      .log {
        list-style: none;
        padding: 0;
        margin: 12px 0 0;
      }
      .log li {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 2px 10px;
        padding: 8px 4px;
        border-bottom: 1px solid var(--fc-divider);
      }
      .who {
        grid-column: 1 / -1;
        font-size: 12px;
        color: var(--fc-muted);
      }
      .tag {
        font-size: 11px;
        padding: 0 6px;
        border-radius: 8px;
        background: var(--fc-surface);
      }
      .a {
        font-weight: 600;
        align-self: center;
      }
      .yes .a,
      .correct .a {
        color: var(--fc-accent);
      }
      .no .a,
      .wrong .a {
        color: var(--fc-danger, #e5484d);
      }
      .maybe .a {
        color: var(--fc-muted);
      }
    `,
  ];
}

customElements.define("family-chat-board-whoami", WhoAmIBoard);
