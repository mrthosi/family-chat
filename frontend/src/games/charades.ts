import { css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { DrawBoard } from "./sketch";

interface Card {
  w: string;
  t: string[];
}

/** A clue or a guess, or what became of a word. */
interface Entry {
  seat?: number;
  text?: string;
  word?: string;
  by?: number | null;
  pass?: boolean;
  taboo?: boolean;
}

interface Turn {
  seat: number;
  how: string;
  found: string[];
  missed: string[];
}

const WAYS: Record<string, string> = { say: "💬", draw: "🎨", act: "🎭" };
const TEAMS = ["team_a", "team_b"] as const;

/** Say it, draw it, act it!: the canvas and tools come from draw and guess. */
class CharadesBoard extends DrawBoard {
  static properties = { ...DrawBoard.properties, _clue: { state: true } };
  protected canEnd = false;
  private _clue = "";

  protected get _drawer(): boolean {
    const s = this.state;
    return this.active && s.phase === "play" && s.how === "draw" && this.seat === s.explainer;
  }

  protected willUpdate(changed: PropertyValues): void {
    if (!changed.has("state")) return;
    const s = this.state;
    if (s.deadline !== this._deadlineOf) {
      this._deadlineOf = s.deadline;
      this._deadline = Date.now() + (s.remaining ?? 0) * 1000;
    }
    const strokes = s.strokes ?? [];
    this._pending = this._pending.filter((item) => item.epoch === s.epoch && item.index >= strokes.length);
    if (s.phase !== "play" || s.how !== "draw" || !this.active) {
      this._pending = [];
      this._current = null;
    }
  }

  protected _shown() {
    const s = this.state;
    if (s.phase !== "play" || s.how !== "draw" || s.result) return [];
    return [...(s.strokes ?? []), ...this._pending.map((item) => item.piece)];
  }

  private _team(seat: number): number | null {
    const teams: number[][] | null = this.state.teams;
    if (!teams) return null;
    return teams[0].includes(seat) ? 0 : 1;
  }

  private _way(how: string): string {
    return `${WAYS[how] ?? ""} ${this.t(`charades_${how}` as "charades_say")}`;
  }

  private _sendClue(): void {
    const text = this._clue.trim();
    if (!text) return;
    this._clue = "";
    this.move({ say: text });
  }

  private _input(value: string, placeholder: string, set: (v: string) => void, send: () => void, label: string) {
    return html`<form class="guess" @submit=${(ev: Event) => ev.preventDefault()}>
      <input
        type="text"
        maxlength="200"
        autocomplete="off"
        enterkeyhint="send"
        .value=${value}
        placeholder=${placeholder}
        @input=${(ev: Event) => set((ev.target as HTMLInputElement).value)}
        @keydown=${(ev: KeyboardEvent) => ev.key === "Enter" && send()}
      />
      <button class="btn primary" type="button" @click=${send}>${label}</button>
    </form>`;
  }

  private _scores(): TemplateResult {
    const s = this.state;
    if (!s.teams) return this.scoreboard(s.scores, s.left);
    const teams: number[][] = s.teams;
    const left: number[] = s.left;
    return html`<div class="teams">
      ${teams.map(
        (members, team) => html`<div class="team t${team} ${this.seat !== null && members.includes(this.seat) ? "mine" : ""}">
          <div class="team-head">
            <span>${this.t(TEAMS[team])}</span><b>${this.t("points", { n: s.team_scores[team] })}</b>
          </div>
          <div class="members">
            ${members.map(
              (seat) => html`<span class=${left.includes(seat) ? "gone" : ""}>${this.seatName(seat)}</span>`,
            )}
          </div>
        </div>`,
      )}
    </div>`;
  }

  private _card(): TemplateResult | typeof nothing {
    const s = this.state;
    const card: Card | null = s.card;
    if (s.phase !== "play") return nothing;
    if (!card) {
      if (this.seat === null) return nothing;
      return html`<div class="note">${this.t(s.how === "act" ? "charades_guess_aloud" : "charades_guess_it")}</div>`;
    }
    const mine = this.seat === s.explainer;
    return html`<div class="card secret">
      ${mine ? nothing : html`<div class="muted small">${this.t("charades_watch")}</div>`}
      <div class="word big">${card.w}</div>
      ${s.how === "say"
        ? html`<div class="taboo">
            <span class="muted small">${this.t("charades_forbidden")}</span>
            ${card.t.map((word) => html`<span class="chip">${word}</span>`)}
          </div>`
        : nothing}
    </div>`;
  }

  private _actions(): TemplateResult | typeof nothing {
    const s = this.state;
    if (!this.active || s.phase !== "play" || this.seat !== s.explainer) return nothing;
    return html`${s.how === "say"
        ? this._input(this._clue, this.t("charades_clue"), (v) => (this._clue = v), () => this._sendClue(), this.t("charades_send"))
        : nothing}
      <div class="buttons">
        ${s.how === "act"
          ? html`<button class="btn primary big-btn" @click=${() => this.move({ got: true })}>
              ✓ ${this.t("charades_got")}
            </button>`
          : nothing}
        <button class="btn" @click=${() => this.move({ pass: true })}>⏭ ${this.t("charades_pass")}</button>
      </div>`;
  }

  private _guessing(): TemplateResult | typeof nothing {
    const s = this.state;
    if (!this.active || s.phase !== "play" || s.how === "act" || this.seat === null || this.seat === s.explainer) {
      return nothing;
    }
    if (s.left.includes(this.seat)) return nothing;
    const team = this._team(s.explainer);
    if (team !== null && this._team(this.seat) !== team) return nothing;
    return this._input(this._guess, this.t("draw_guess_placeholder"), (v) => (this._guess = v), () => this._sendGuess(), this.t("guess"));
  }

  private _log(): TemplateResult | typeof nothing {
    const log: Entry[] = this.state.log ?? [];
    if (this.state.phase !== "play" || !log.length) return nothing;
    const explainer = this.state.explainer;
    return html`<ol class="guesses">
      ${log
        .slice(-14)
        .reverse()
        .map((entry) => {
          if (entry.word !== undefined) {
            if (entry.taboo) return html`<li class="bad">🚫 ${this.t("charades_taboo", { word: entry.word })}</li>`;
            if (entry.pass) return html`<li class="muted">⏭ ${this.t("charades_passed", { word: entry.word })}</li>`;
            return html`<li class="ok">
              ✓ ${entry.word}${typeof entry.by === "number" ? ` · ${this.seatName(entry.by)}` : ""}
            </li>`;
          }
          const clue = entry.seat === explainer;
          return html`<li class=${clue ? "clue" : ""}>
            <span class="who">${this.seatName(entry.seat ?? 0)}:</span> ${entry.text}
          </li>`;
        })}
    </ol>`;
  }

  private _ready(): TemplateResult | typeof nothing {
    const s = this.state;
    if (!this.active || s.phase !== "ready") return nothing;
    const team = this._team(s.explainer);
    const who = team === null ? this.seatName(s.explainer) : `${this.seatName(s.explainer)} (${this.t(TEAMS[team])})`;
    const last: Turn | undefined = s.history?.[s.history.length - 1];
    return html`${last
        ? html`<div class="last">
            <b>${this.t("charades_last", { name: this.seatName(last.seat), n: last.found.length })}</b>
            ${last.found.length ? html`<span class="small">✓ ${last.found.join(", ")}</span>` : nothing}
            ${last.missed.length ? html`<span class="muted small">✗ ${last.missed.join(", ")}</span>` : nothing}
          </div>`
        : nothing}
      <div class="card center">
        <div class="way">${this._way(s.how)}</div>
        <div>${this.t("charades_next", { name: who, n: s.turn_time })}</div>
        ${this.seat === s.explainer
          ? html`<div class="muted small">${this.t(`charades_hint_${s.how}` as "charades_hint_say")}</div>
              <button class="btn primary big-btn" @click=${() => this.move({ start: true })}>
                ▶ ${this.t("charades_start")}
              </button>`
          : nothing}
      </div>`;
  }

  private _results(): TemplateResult {
    const history: Turn[] = this.state.history ?? [];
    return html`<div class="history">
      ${history.map(
        (turn) => html`<div class="turn">
          <b>${WAYS[turn.how] ?? ""} ${this.seatName(turn.seat)}: ${this.t("points", { n: turn.found.length })}</b>
          ${turn.found.length ? html`<div class="small">✓ ${turn.found.join(", ")}</div>` : nothing}
        </div>`,
      )}
    </div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    const playing = this.active && s.phase === "play";
    return html`<div class="panel">
      ${this.active
        ? html`<div class="top">
            <span class="muted small">${this.t("charades_turn", { n: s.turn_no, total: s.turn_count })}</span>
            ${playing ? html`<span class="small">${this._way(s.how)} · ${this.seatName(s.explainer)}</span>` : nothing}
            ${playing ? this._timer() : nothing}
          </div>`
        : nothing}
      ${this._ready()} ${playing ? this._card() : nothing}
      ${playing && s.how === "draw"
        ? html`<canvas
            class=${this._drawer ? "mine" : ""}
            @pointerdown=${this._down}
            @pointermove=${this._moveTo}
            @pointerup=${this._up}
            @pointercancel=${this._up}
          ></canvas>`
        : nothing}
      ${this._drawer ? this._tools() : nothing} ${this._actions()} ${this._guessing()} ${this._log()}
      ${this._scores()} ${this.active ? nothing : this._results()}
    </div>`;
  }

  static styles = [
    ...DrawBoard.styles,
    css`
      .center {
        text-align: center;
      }
      .note {
        text-align: center;
        margin: 8px 0;
        color: var(--fc-muted);
      }
      .secret {
        text-align: center;
        border: 2px dashed var(--fc-accent);
        margin-bottom: 8px;
      }
      .word.big {
        font-size: 24px;
        margin: 4px 0;
      }
      .taboo {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: 6px;
        margin-top: 6px;
      }
      .chip {
        padding: 3px 10px;
        border-radius: 12px;
        background: color-mix(in srgb, var(--fc-danger, #e5484d) 22%, var(--fc-surface));
        font-size: 14px;
      }
      .buttons {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
        margin-top: 10px;
      }
      .big-btn {
        font-size: 18px;
        padding: 12px 22px;
      }
      .card .big-btn {
        margin-top: 10px;
      }
      .way {
        font-size: 20px;
        font-weight: 600;
        margin-bottom: 4px;
      }
      .guesses .clue {
        font-weight: 600;
      }
      .guesses .bad {
        color: var(--fc-danger, #e5484d);
        font-weight: 600;
      }
      .teams {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-top: 12px;
      }
      .team {
        border-radius: 12px;
        padding: 8px 10px;
        background: var(--fc-surface);
        border: 2px solid transparent;
      }
      .team.t0 {
        border-left: 6px solid var(--p1);
      }
      .team.t1 {
        border-left: 6px solid var(--p0);
      }
      .team.mine {
        border-top-color: var(--fc-divider);
        border-right-color: var(--fc-divider);
        border-bottom-color: var(--fc-divider);
      }
      .team-head {
        display: flex;
        justify-content: space-between;
        font-weight: 600;
        font-size: 14px;
      }
      .members {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 8px;
        font-size: 13px;
        color: var(--fc-muted);
        margin-top: 4px;
      }
      .members .gone {
        text-decoration: line-through;
      }
      .history {
        margin-top: 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .turn {
        background: var(--fc-surface);
        border-radius: 10px;
        padding: 6px 10px;
        overflow-wrap: anywhere;
      }
    `,
  ];
}

customElements.define("family-chat-board-charades", CharadesBoard);
