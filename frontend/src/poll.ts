import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import type { StringKey, Translate } from "./i18n";
import { RATINGS, isRated, ranked, suggested, votersOf, waitingFor, type PollAction } from "./poll-logic";
import type { Poll, PollOption, PollVote } from "./types";

const EMOJI: Record<"food" | "rate", Record<(typeof RATINGS)[number], string>> = {
  food: { good: "😋", ok: "😐", no: "🚫" },
  rate: { good: "👍", ok: "😐", no: "🚫" },
};

/**
 * A poll's chat card. It only shows the poll and asks for changes with
 * "poll-action" events; the panel does the server calls.
 *
 * While the poll is open the options keep their order, so that no button
 * moves away under a finger; the ranking shows on request and when closed.
 */
export class FamilyChatPoll extends LitElement {
  static properties = {
    poll: { attribute: false },
    heading: { attribute: false },
    language: { attribute: false },
    me: { attribute: false },
    members: { attribute: false },
    canManage: { attribute: false },
    canList: { attribute: false },
    names: { attribute: false },
    t: { attribute: false },
    _sorted: { state: true },
    _draft: { state: true },
    _chosen: { state: true },
  };

  poll!: Poll;
  heading = "";
  language = "en";
  me = "";
  /** User ids of the conversation's members. */
  members: string[] = [];
  canManage = false;
  /** There is a shared list to put the result on. */
  canList = false;
  names!: (userId: string) => string;
  t!: Translate;
  private _sorted = false;
  private _draft = "";
  /** Option ids ticked for the list; null: not choosing. */
  private _chosen: Set<number> | null = null;

  private _emit(detail: PollAction): void {
    this.dispatchEvent(new CustomEvent("poll-action", { detail }));
  }

  private _vote(option: PollOption, value: PollVote): void {
    const current = this.poll.votes[this.me]?.[option.id];
    this._emit({ action: "vote", option: option.id, value: current === value ? null : value });
  }

  private _add(ev: Event): void {
    ev.preventDefault();
    const text = this._draft.trim();
    if (!text) return;
    this._draft = "";
    this._emit({ action: "add", text });
  }

  private _remove(option: PollOption): void {
    if (window.confirm(this.t("poll_confirm_remove", { item: option.text }))) {
      this._emit({ action: "remove", option: option.id });
    }
  }

  private _toList(): void {
    if (!this._chosen) {
      this._chosen = new Set(suggested(this.poll).map((o) => o.id));
      return;
    }
    const items = ranked(this.poll).filter((o) => this._chosen!.has(o.id));
    this._chosen = null;
    if (items.length) this._emit({ action: "list", items: items.map((o) => o.text) });
  }

  private _toggleChosen(option: PollOption): void {
    const chosen = new Set(this._chosen);
    if (!chosen.delete(option.id)) chosen.add(option.id);
    this._chosen = chosen;
  }

  private _time(seconds: number): string {
    return new Date(seconds * 1000).toLocaleString(this.language, {
      month: "short",
      day: "numeric",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  private _people(users: string[]): string {
    return users.map((u) => this.names(u)).join(", ");
  }

  private _label(vote: (typeof RATINGS)[number]): string {
    return this.t(`poll_${this.poll.mode === "food" ? "food" : "rate"}_${vote}` as StringKey);
  }

  protected render(): TemplateResult {
    const { poll } = this;
    const closed = poll.closed_at !== null;
    const rated = isRated(poll.mode);
    const choosing = closed && this._chosen !== null;
    const sorted = closed || this._sorted;
    const waiting = waitingFor(poll, this.members);
    const canRemind = !closed && waiting.some((u) => u !== this.me);
    return html`
      <div class="head">
        <b>🗳️ ${this.heading}</b>
        ${closed ? html`<span class="closed">🔒 ${this.t("poll_closed")}</span>` : nothing}
        ${!closed && poll.closes_at
          ? html`<span class="closed">⏳ ${this.t("poll_until", { time: this._time(poll.closes_at) })}</span>`
          : nothing}
      </div>
      ${rated
        ? html`<div class="legend">
            ${RATINGS.map((vote) => html`<span>${this._emoji(vote)} ${this._label(vote)}</span>`)}
          </div>`
        : nothing}
      ${choosing ? html`<div class="note">${this.t("poll_to_list_hint")}</div>` : nothing}
      ${(sorted ? ranked(poll) : poll.options).map((option, index) =>
        choosing ? this._renderChoice(option) : this._renderOption(option, sorted ? index + 1 : null, closed, rated),
      )}
      ${closed
        ? nothing
        : html`<form @submit=${this._add}>
            <input
              type="text"
              maxlength="100"
              enterkeyhint="done"
              placeholder=${this.t("poll_add")}
              aria-label=${this.t("poll_add")}
              .value=${this._draft}
              @input=${(ev: Event) => (this._draft = (ev.target as HTMLInputElement).value)}
            />
            <button class="add" ?disabled=${!this._draft.trim()} aria-label=${this.t("poll_add")}>+</button>
          </form>`}
      <div class="note">
        ${waiting.length ? this.t("poll_waiting", { names: this._people(waiting) }) : `✓ ${this.t("poll_all_voted")}`}
      </div>
      <div class="buttons">
        ${choosing
          ? html`<button @click=${() => (this._chosen = null)}>${this.t("cancel")}</button>`
          : nothing}
        ${closed
          ? nothing
          : html`<button @click=${() => (this._sorted = !this._sorted)}>
              ${this.t(this._sorted ? "poll_unsort" : "poll_sort")}
            </button>`}
        ${canRemind ? html`<button @click=${() => this._emit({ action: "remind" })}>${this.t("poll_remind")}</button>` : nothing}
        ${this.canManage && !choosing
          ? html`<button @click=${() => this._emit({ action: "close", closed: !closed })}>
              ${this.t(closed ? "poll_reopen" : "poll_close")}
            </button>`
          : nothing}
        ${closed && this.canList
          ? html`<button class="primary" ?disabled=${choosing && !this._chosen!.size} @click=${this._toList}>
              ${this.t("poll_to_list")}
            </button>`
          : nothing}
      </div>
    `;
  }

  private _emoji(vote: (typeof RATINGS)[number]): string {
    return EMOJI[this.poll.mode === "food" ? "food" : "rate"][vote];
  }

  private _renderChoice(option: PollOption): TemplateResult {
    return html`<label class="option choice">
      <input type="checkbox" .checked=${this._chosen!.has(option.id)} @change=${() => this._toggleChosen(option)} />
      <span>${option.text}</span>
    </label>`;
  }

  private _renderOption(option: PollOption, rank: number | null, closed: boolean, rated: boolean): TemplateResult {
    const mine = this.poll.votes[this.me]?.[option.id];
    const refused = votersOf(this.poll, option, "no").length > 0;
    const canRemove = !closed && this.poll.options.length > 1 && (this.canManage || option.by === this.me);
    const title = html`<span class="text">${rank ? html`<i>${rank}.</i> ` : nothing}${option.text}</span>`;
    const remove = canRemove
      ? html`<button
          class="remove"
          aria-label=${`${this.t("poll_remove")}: ${option.text}`}
          title=${this.t("poll_remove")}
          @click=${() => this._remove(option)}
        >
          ×
        </button>`
      : nothing;
    if (!rated) {
      const voters = votersOf(this.poll, option, "yes");
      const share = (voters.length / Math.max(1, this.members.length)) * 100;
      return html`<div class="option">
        <div class="row">
          <button
            class="pick ${mine ? "mine" : ""}"
            style="--share:${Math.min(100, share)}%"
            aria-pressed=${mine ? "true" : "false"}
            ?disabled=${closed}
            @click=${() => this._vote(option, "yes")}
          >
            <span class="mark ${this.poll.mode}">${mine ? "✓" : ""}</span>${title}<b>${voters.length || ""}</b>
          </button>
          ${remove}
        </div>
        ${voters.length ? html`<div class="voters">${this._people(voters)}</div>` : nothing}
      </div>`;
    }
    const given = RATINGS.map((vote) => ({ vote, voters: votersOf(this.poll, option, vote) }));
    const voted = given.filter(({ voters }) => voters.length);
    return html`<div class="option ${closed && refused ? "refused" : ""}">
      <div class="row">${title}${remove}</div>
      ${closed ? nothing : html`<div class="grades">
        ${given.map(
          ({ vote, voters }) => html`<button
            class="grade ${vote} ${mine === vote ? "mine" : ""}"
            aria-label=${`${option.text}: ${this._label(vote)}`}
            aria-pressed=${mine === vote ? "true" : "false"}
            title=${this._label(vote)}
            ?disabled=${closed}
            @click=${() => this._vote(option, vote)}
          >
            ${this._emoji(vote)}<b>${voters.length || ""}</b>
          </button>`,
        )}
      </div>`}
      ${voted.length
        ? html`<div class="voters">
            ${voted.map(
              ({ vote, voters }) =>
                html`<span>${this._emoji(vote)} ${closed ? html`<b>${voters.length}</b> ` : nothing}${this._people(voters)}</span>`,
            )}
          </div>`
        : nothing}
    </div>`;
  }

  static styles = css`
    :host {
      display: block;
      box-sizing: border-box;
      width: 100%;
      padding: 12px;
      border-radius: var(--fc-radius);
      background: var(--fc-surface);
      color: var(--fc-text);
      border: 1px solid var(--fc-divider);
      box-shadow: 0 1px 0.5px rgba(0, 0, 0, 0.08);
      font-size: 15px;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }
    button {
      font: inherit;
      color: inherit;
      background: none;
      border: 0;
      padding: 0;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    button:disabled {
      cursor: default;
    }
    .head {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 16px;
      overflow-wrap: anywhere;
    }
    .closed,
    .legend,
    .note,
    .voters {
      font-size: 13px;
      color: var(--fc-muted);
    }
    .legend,
    .voters {
      display: flex;
      flex-wrap: wrap;
      gap: 2px 10px;
    }
    .legend {
      margin-top: 4px;
    }
    .option {
      padding: 10px 0;
      border-bottom: 1px solid var(--fc-divider);
    }
    .option.refused .text {
      opacity: 0.6;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .text {
      flex: 1;
      min-width: 0;
      text-align: left;
      font-weight: 500;
      overflow-wrap: anywhere;
    }
    .text i {
      font-style: normal;
      color: var(--fc-muted);
    }
    .remove {
      flex: none;
      width: 32px;
      height: 28px;
      font-size: 20px;
      line-height: 1;
      color: var(--fc-muted);
    }
    .grades {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      margin: 6px 0 4px;
    }
    .grade {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 38px;
      border-radius: 12px;
      background: var(--fc-bg);
      border: 2px solid transparent;
      font-size: 18px;
    }
    .grade b {
      font-size: 14px;
    }
    .grade.mine {
      border-color: var(--fc-accent);
    }
    .pick {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 42px;
      padding: 6px 12px 6px 10px;
      border-radius: 12px;
      border: 2px solid transparent;
      background: linear-gradient(
          to right,
          color-mix(in srgb, var(--fc-accent) 22%, transparent) var(--share),
          transparent var(--share)
        )
        border-box var(--fc-bg);
    }
    .pick.mine {
      border-color: var(--fc-accent);
    }
    .mark {
      flex: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      box-sizing: border-box;
      border: 2px solid var(--fc-muted);
      border-radius: 50%;
      font-size: 13px;
      line-height: 1;
    }
    .mark.multi {
      border-radius: 6px;
    }
    .mine .mark {
      background: var(--fc-accent);
      border-color: var(--fc-accent);
      color: var(--fc-accent-fg);
    }
    .pick + .remove {
      margin-right: -6px;
    }
    .row + .voters {
      margin: 4px 0 0 4px;
    }
    .choice {
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
    }
    .choice input {
      width: 20px;
      height: 20px;
      flex: none;
      accent-color: var(--fc-accent);
    }
    form {
      display: flex;
      gap: 6px;
      margin: 10px 0;
    }
    form input {
      flex: 1;
      min-width: 0;
      padding: 8px 12px;
      font: inherit;
      font-size: 16px;
      color: var(--fc-text);
      background: var(--fc-bg);
      border: 1px solid var(--fc-divider);
      border-radius: 18px;
      outline: none;
      user-select: text;
      -webkit-user-select: text;
    }
    .add {
      flex: none;
      width: 38px;
      border-radius: 50%;
      font-size: 22px;
      line-height: 1;
      background: var(--fc-accent);
      color: var(--fc-accent-fg);
    }
    .add:disabled,
    .buttons button:disabled {
      opacity: 0.4;
    }
    .note {
      margin-top: 8px;
    }
    .buttons {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
      margin-top: 10px;
    }
    .buttons:empty {
      display: none;
    }
    .buttons button {
      padding: 7px 14px;
      border-radius: 18px;
      background: var(--fc-bg);
      font-size: 14px;
      font-weight: 600;
    }
    .buttons .primary {
      background: var(--fc-accent);
      color: var(--fc-accent-fg);
    }
  `;
}

if (!customElements.get("family-chat-poll")) {
  customElements.define("family-chat-poll", FamilyChatPoll);
}
