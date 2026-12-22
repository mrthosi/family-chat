import { css, html, nothing, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

interface Entry {
  from: number;
  to: number;
  question: string;
  answer: string;
}

interface Pending {
  from: number;
  to: number;
  text: string;
}

/** Who is the spy?: questions and answers, then a vote. */
class SpyBoard extends BoardElement {
  static properties = {
    ...BoardElement.properties,
    _text: { state: true },
    _target: { state: true },
    _guessing: { state: true },
  };

  private _text = "";
  private _target: number | null = null;
  private _guessing = false;

  private _send(move: Record<string, unknown>): void {
    this.move(move);
    this._text = "";
    this._target = null;
    this._guessing = false;
  }

  private _active(): number[] {
    const left: number[] = this.state.left;
    return this.players.map((_, seat) => seat).filter((seat) => !left.includes(seat));
  }

  private _compose(placeholder: string, send: (text: string) => void, ready = true): TemplateResult {
    const submit = () => {
      if (ready && this._text.trim()) send(this._text.trim());
    };
    return html`<form class="compose" @submit=${(ev: Event) => ev.preventDefault()}>
      <textarea
        rows="2"
        maxlength="200"
        .value=${this._text}
        placeholder=${placeholder}
        @input=${(ev: Event) => (this._text = (ev.target as HTMLTextAreaElement).value)}
        @keydown=${(ev: KeyboardEvent) => {
          if (ev.key === "Enter" && !ev.shiftKey) {
            ev.preventDefault();
            submit();
          }
        }}
      ></textarea>
      <div class="buttons">
        <button class="btn primary" type="button" ?disabled=${!ready || !this._text.trim()} @click=${submit}>
          ${this.t("spy_send")}
        </button>
      </div>
    </form>`;
  }

  private _role(): TemplateResult {
    const places: string[] = this.state.places;
    if (this.seat === null) return html``;
    if (this.state.place === null) {
      return html`<div class="card role spy">
        <b>${this.t("spy_you_are")}</b>
        <div class="muted small">${this.t("spy_you_are_hint")}</div>
      </div>`;
    }
    return html`<div class="card role">
      <b>📍 ${this.t("spy_place", { place: places[this.state.place] })}</b>
      <div class="muted small">${this.t("spy_place_hint")}</div>
    </div>`;
  }

  private _places(pick: boolean): TemplateResult {
    const places: string[] = this.state.places;
    const mine = this.state.place;
    return html`<details class="places" ?open=${pick}>
      <summary class="muted small">${pick ? this.t("spy_guess_pick") : this.t("spy_places")}</summary>
      <div class="place-grid">
        ${places.map(
          (place, i) =>
            html`<button
              class="place ${mine === i || this.state.guess === i ? "picked" : ""}"
              ?disabled=${!pick}
              @click=${() => this._send({ guess: i })}
            >
              ${place}
            </button>`,
        )}
      </div>
    </details>`;
  }

  private _log(): TemplateResult {
    const log: Entry[] = this.state.log;
    if (!log.length) return html``;
    return html`<div class="log">
      ${log.map(
        (entry) =>
          html`<div class="qa">
            <div>
              <b>${this.seatName(entry.from)} → ${this.seatName(entry.to)}:</b>
              ${entry.question}
            </div>
            <div class="answer">↳ ${entry.answer}</div>
          </div>`,
      )}
    </div>`;
  }

  private _vote(): TemplateResult {
    const votes: Record<string, number> = this.state.votes;
    const mine = this.seat === null ? undefined : votes[String(this.seat)];
    if (this.seat === null || mine !== undefined) {
      const waiting = this._active()
        .filter((seat) => votes[String(seat)] === undefined)
        .map((seat) => this.seatName(seat))
        .join(", ");
      return html`<div class="card center muted">${this.t("spy_voted", { names: waiting })}</div>`;
    }
    return html`<div class="card">
      <b>${this.t("spy_vote")}</b>
      <div class="people">
        ${this._active()
          .filter((seat) => seat !== this.seat)
          .map(
            (seat) =>
              html`<button class="btn" @click=${() => this._send({ vote: seat })}>${this.seatName(seat)}</button>`,
          )}
      </div>
    </div>`;
  }

  private _play(): TemplateResult {
    const phase: string = this.state.phase;
    const pending: Pending | null = this.state.pending;
    const isSpy = this.seat !== null && this.state.place === null;
    if (phase === "vote") return this._vote();
    if (phase === "guess") {
      const spy: number = this.state.spy;
      return html`<div class="card center">${this.t("spy_caught", { name: this.seatName(spy) })}</div>
        ${this.myTurn ? this._places(true) : nothing}`;
    }
    if (phase === "answer" && pending) {
      if (this.myTurn) {
        return html`<div class="card">
            <div class="muted small">${this.t("spy_answer_to", { name: this.seatName(pending.from) })}</div>
            <div class="question">${pending.text}</div>
          </div>
          ${this._compose(this.t("spy_answer_placeholder"), (text) => this._send({ answer: text }))}`;
      }
      return html`<div class="card">
        <div>
          <b>${this.seatName(pending.from)} → ${this.seatName(pending.to)}:</b>
          ${pending.text}
        </div>
        <div class="muted small">${this.t("spy_answering", { name: this.seatName(pending.to) })}</div>
      </div>`;
    }
    // Asking.
    const asker: number = this.state.asker;
    if (!this.myTurn) {
      return html`<div class="card center muted">${this.t("spy_asking", { name: this.seatName(asker) })}</div>`;
    }
    if (this._guessing) {
      return html`${this._places(true)}
        <div class="buttons center">
          <button class="btn" @click=${() => (this._guessing = false)}>${this.t("spy_guess_cancel")}</button>
        </div>`;
    }
    return html`<div class="card">
        <b>${this.t("spy_ask_to")}</b>
        <div class="people">
          ${this._active()
            .filter((seat) => seat !== this.seat)
            .map(
              (seat) =>
                html`<button
                  class="btn ${this._target === seat ? "primary" : ""}"
                  @click=${() => (this._target = seat)}
                >
                  ${this.seatName(seat)}
                </button>`,
            )}
        </div>
      </div>
      ${this._compose(
        this.t("spy_ask_placeholder"),
        (text) => this._send({ to: this._target, ask: text }),
        this._target !== null,
      )}
      ${isSpy
        ? html`<div class="buttons center">
            <button class="btn" @click=${() => (this._guessing = true)}>🎯 ${this.t("spy_guess_now")}</button>
          </div>`
        : nothing}`;
  }

  /** Who voted for whom; shown once the game is over. */
  private _votes(): TemplateResult {
    const votes: Record<string, number> = this.state.votes;
    // No vote was held: the spy named a place first, or the game was abandoned.
    if (!Object.keys(votes).length) return html``;
    const spy: number = this.state.spy;
    const seats = this.players
      .map((_, seat) => seat)
      .filter((seat) => votes[String(seat)] !== undefined || !this.state.left.includes(seat));
    return html`<div class="card votes">
      <b>${this.t("spy_votes")}</b>
      ${seats.map((seat) => {
        const target = votes[String(seat)];
        return html`<div class="vote">
          <span>${this.seatName(seat)}</span>
          <span class="muted">→</span>
          ${target === undefined
            ? html`<span class="muted">${this.t("spy_no_vote")}</span>`
            : html`<span>${this.seatName(target)}${target === spy ? " 🕵️" : ""}</span>`}
        </div>`;
      })}
    </div>`;
  }

  private _over(): TemplateResult {
    const places: string[] = this.state.places;
    const guess: number | null = this.state.guess;
    return html`<div class="card center">
        <div>
          <b>${this.t("spy_was", { name: this.seatName(this.state.spy) })}</b>
        </div>
        <div>${this.t("spy_place_was", { place: places[this.state.place] })}</div>
        ${guess !== null
          ? html`<div class="muted">${this.t("spy_guessed_place", { place: places[guess] })}</div>`
          : nothing}
      </div>
      ${this._votes()} ${this._log()}`;
  }

  protected render(): TemplateResult {
    if (!this.active) return html`<div class="panel">${this._over()}</div>`;
    const phase: string = this.state.phase;
    return html`<div class="panel">
      ${this._role()}
      <div class="center muted small">${this.t("spy_asked", { n: this.state.asked, total: this.state.limit })}</div>
      ${this._play()} ${this._log()} ${phase !== "guess" && !this._guessing ? this._places(false) : nothing}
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
      .role {
        text-align: center;
        border: 2px dashed var(--fc-accent);
        margin-bottom: 8px;
      }
      .role.spy {
        border-color: var(--fc-danger, #e5484d);
      }
      .question {
        font-size: 17px;
        font-weight: 600;
        margin-top: 4px;
        overflow-wrap: anywhere;
      }
      .people {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }
      .compose {
        margin: 10px 0;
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
        justify-content: flex-end;
        gap: 8px;
        margin-top: 8px;
      }
      .buttons.center {
        justify-content: center;
      }
      .log {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 12px 0;
      }
      .qa {
        background: var(--fc-surface);
        border-radius: 10px;
        padding: 8px 12px;
        overflow-wrap: anywhere;
      }
      .qa .answer {
        color: var(--fc-muted);
      }
      .votes {
        margin-top: 8px;
      }
      .vote {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
        gap: 10px;
        margin-top: 6px;
        overflow-wrap: anywhere;
      }
      .vote span:first-child {
        text-align: right;
      }
      .places {
        margin-top: 12px;
      }
      .places summary {
        cursor: pointer;
        margin-bottom: 8px;
      }
      .place-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
        gap: 6px;
      }
      .place {
        padding: 8px;
        border-radius: 10px;
        background: var(--fc-surface);
        border: 2px solid transparent;
        font-size: 14px;
      }
      .place[disabled] {
        cursor: default;
      }
      .place.picked {
        border-color: var(--fc-accent);
      }
    `,
  ];
}

customElements.define("family-chat-board-spy", SpyBoard);
