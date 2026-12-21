import { css, html, nothing, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

interface Question {
  topic: string;
  text: string;
  answers: string[];
  correct?: number;
}

interface Round {
  locked: (number | null)[];
  correct: number;
}

interface Said {
  seat: number;
  text: string;
}

const LETTERS = ["A", "B", "C", "D"];
const TEAMS = ["team_a", "team_b"] as const;

/** Team quiz: each team agrees on one answer in its own chat. */
class TeamQuizBoard extends BoardElement {
  static properties = { ...BoardElement.properties, _text: { state: true } };
  private _text = "";

  private _say(): void {
    const text = this._text.trim();
    if (!text) return;
    this.move({ say: text });
    this._text = "";
  }

  private _teamName(team: number): string {
    return this.t(TEAMS[team]);
  }

  private _review(question: Question, round: Round, label: string): TemplateResult {
    const answer = (i: number | null) => (i === null ? "–" : question.answers[i]);
    const [a, b] = round.locked;
    const mark = (i: number | null) => (i === round.correct ? "✓" : "✗");
    return html`<div class="card review">
      <div class="muted small">${label}</div>
      <div class="qtext">${question.text}</div>
      <div class="right">${this.t("right_answer", { answer: question.answers[round.correct] })}</div>
      ${a === b
        ? html`<div class="small">${mark(a)} ${this.t("team_both", { answer: answer(a) })}</div>`
        : html`<div class="small">${mark(a)} ${this._teamName(0)}: ${answer(a)}</div>
            <div class="small">${mark(b)} ${this._teamName(1)}: ${answer(b)}</div>`}
    </div>`;
  }

  private _teams(): TemplateResult {
    const teams: number[][] = this.state.teams;
    const scores: number[] = this.state.scores;
    const left: number[] = this.state.left;
    return html`<div class="teams">
      ${teams.map(
        (members, team) =>
          html`<div class="team t${team} ${this.state.team === team ? "mine" : ""}">
            <div class="team-head">
              <span>${this._teamName(team)}</span><b>${this.t("points", { n: scores[team] })}</b>
            </div>
            <div class="members">
              ${members.map(
                (seat) =>
                  html`<span class="member ${left.includes(seat) ? "gone" : ""}"
                    >${this.seatName(seat)}${left.includes(seat) ? ` (${this.t("left")})` : ""}</span
                  >`,
              )}
              ${this.state.helped === team ? html`<span class="member bot">🤖</span>` : nothing}
            </div>
          </div>`,
      )}
    </div>`;
  }

  private _chat(): TemplateResult {
    const chat: Said[] = this.state.chat;
    if (this.seat === null || this.state.team === null) return html``;
    return html`<div class="chat">
      ${chat.map(
        (said) =>
          html`<div class="said ${said.seat === this.seat ? "me" : ""}">
            <b>${this.seatName(said.seat)}:</b> ${said.text}
          </div>`,
      )}
      <form class="say" @submit=${(ev: Event) => ev.preventDefault()}>
        <input
          maxlength="200"
          .value=${this._text}
          placeholder=${this.t("team_chat_placeholder")}
          @input=${(ev: Event) => (this._text = (ev.target as HTMLInputElement).value)}
          @keydown=${(ev: KeyboardEvent) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              this._say();
            }
          }}
        />
        <button class="btn primary" type="button" ?disabled=${!this._text.trim()} @click=${() => this._say()}>➤</button>
      </form>
    </div>`;
  }

  protected render(): TemplateResult {
    const questions: Question[] = this.state.questions;
    const history: Round[] = this.state.history;
    const total: number = this.state.total ?? questions.length;
    if (!this.active) {
      return html`<div class="panel">
        <h3>${this.t("results")}</h3>
        ${this._teams()}
        ${history.map((round, i) => this._review(questions[i], round, this.t("question_of", { n: i + 1, total })))}
      </div>`;
    }
    const index: number = this.state.index;
    const question = questions[index];
    const team: number | null = this.state.team;
    const picks: Record<string, number> = this.state.picks;
    const locked: (number | null)[] = this.state.locked;
    const mine = this.seat === null ? undefined : picks[String(this.seat)];
    const ours = team === null ? null : locked[team];
    const other = team === null ? null : locked[1 - team];
    const canPick = team !== null && ours === null && this.seat !== null && !this.state.left.includes(this.seat);
    const last = history.length ? history[history.length - 1] : null;
    // The wrong answers the computer struck out (older games: one suggested answer, not shown).
    const struck: number[] = Array.isArray(this.state.hint) ? this.state.hint : [];
    // Who of my team picked what.
    const votes = (i: number) =>
      Object.entries(picks)
        .filter(([, pick]) => pick === i)
        .map(([seat]) => this.seatName(Number(seat)));
    return html`<div class="panel">
      ${this._teams()}
      ${team !== null
        ? html`<div class="center small">${this.t("team_yours", { team: this._teamName(team) })}</div>`
        : nothing}
      ${last ? this._review(questions[index - 1], last, this.t("previous")) : nothing}
      <div class="muted small center">${this.t("question_of", { n: index + 1, total })}</div>
      <div class="qtext big">${question.text}</div>
      <div class="answers">
        ${question.answers.map((answer, i) => {
          const names = votes(i);
          return html`<button
            class="answer ${mine === i ? "picked" : ""} ${ours === i ? "locked" : ""} ${struck.includes(i) ? "struck" : ""}"
            ?disabled=${!canPick || mine === i || struck.includes(i)}
            @click=${() => this.move({ answer: i })}
          >
            <span class="letter">${LETTERS[i]}</span>
            <span class="text"
              >${answer}${names.length ? html`<span class="who">${names.join(", ")}</span>` : nothing}</span
            >
            ${struck.includes(i) ? html`<span class="bot-pick">🤖✗</span>` : nothing}
          </button>`;
        })}
      </div>
      ${struck.length && ours === null
        ? html`<div class="small center hint">${this.t("team_hint")}</div>`
        : nothing}
      ${ours !== null && ours !== undefined
        ? html`<div class="small center hint">${this.t("team_locked", { answer: question.answers[ours] })}</div>`
        : html`<div class="muted small center hint">${this.t("team_majority")}</div>`}
      ${team !== null
        ? html`<div class="muted small center">
            ${this.t(other !== null ? "team_other_done" : "team_other_thinking")}
          </div>`
        : nothing}
      ${this._chat()}
    </div>`;
  }

  static styles = [
    boardStyles,
    css`
      h3 {
        text-align: center;
        margin: 4px 0;
      }
      .small {
        font-size: 13px;
      }
      .center {
        text-align: center;
      }
      .teams {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-bottom: 8px;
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
      .member.gone {
        text-decoration: line-through;
      }
      .qtext {
        font-weight: 600;
        margin: 4px 0;
        overflow-wrap: anywhere;
      }
      .qtext.big {
        font-size: 19px;
        text-align: center;
        margin: 6px 0 14px;
      }
      .right {
        color: var(--fc-accent);
        font-weight: 600;
      }
      .review {
        margin-bottom: 10px;
      }
      .hint {
        margin-top: 8px;
      }
      .answers {
        display: grid;
        gap: 8px;
      }
      .answer {
        display: flex;
        align-items: center;
        gap: 10px;
        text-align: left;
        padding: 12px 14px;
        border-radius: 12px;
        background: var(--fc-surface);
        border: 2px solid transparent;
        font-size: 16px;
        overflow-wrap: anywhere;
      }
      .answer[disabled] {
        cursor: default;
      }
      .answer.struck {
        opacity: 0.4;
      }
      .answer.struck .text {
        text-decoration: line-through;
      }
      .answer.picked {
        border-color: var(--fc-accent);
      }
      .answer.locked {
        background: color-mix(in srgb, var(--fc-accent) 22%, var(--fc-surface));
      }
      .answer .text {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      .who {
        font-size: 12px;
        color: var(--fc-muted);
      }
      .letter {
        flex: none;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--fc-bg);
        font-weight: 700;
        font-size: 14px;
      }
      .chat {
        margin-top: 14px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .said {
        font-size: 14px;
        padding: 4px 10px;
        border-radius: 10px;
        background: var(--fc-surface);
        overflow-wrap: anywhere;
        align-self: flex-start;
      }
      .said.me {
        align-self: flex-end;
      }
      .say {
        display: flex;
        gap: 6px;
        margin-top: 4px;
      }
      .say input {
        flex: 1;
        min-width: 0;
        padding: 8px 12px;
        font: inherit;
        border-radius: 18px;
        border: 1px solid var(--fc-divider);
        background: var(--fc-surface);
        color: var(--fc-text);
      }
    `,
  ];
}

customElements.define("family-chat-board-teamquiz", TeamQuizBoard);
