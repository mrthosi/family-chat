import { css, html, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

interface Question {
  topic: string;
  text: string;
  answers: string[];
  correct?: number;
}

interface Round {
  answers: (number | null)[];
  correct: number;
}

const LETTERS = ["A", "B", "C", "D"];

class QuizBoard extends BoardElement {
  /** Who got a finished question right. */
  private _winners(round: Round): string {
    const names = round.answers
      .map((answer, seat) => (answer === round.correct ? this.seatName(seat) : null))
      .filter((name): name is string => name !== null);
    return names.length ? names.join(", ") : this.t("nobody");
  }

  private _review(question: Question, round: Round, label: string): TemplateResult {
    const mine = this.seat === null ? null : round.answers[this.seat];
    return html`<div class="card review">
      <div class="muted small">${label}</div>
      <div class="qtext">${question.text}</div>
      <div class="right">${this.t("right_answer", { answer: question.answers[round.correct] })}</div>
      ${mine !== null && mine !== undefined && mine !== round.correct
        ? html`<div class="wrong">✗ ${question.answers[mine]}</div>`
        : ""}
      <div class="muted small">${this.t("got_it", { names: this._winners(round) })}</div>
    </div>`;
  }

  protected render(): TemplateResult {
    const questions: Question[] = this.state.questions;
    const history: Round[] = this.state.history;
    const scores: number[] = this.state.scores;
    const left: number[] = this.state.left;
    const total: number = this.state.total ?? questions.length;
    if (!this.active) {
      return html`<div class="panel">
        <h3>${this.t("results")}</h3>
        ${this.scoreboard(scores, left)}
        ${history.map((round, i) => this._review(questions[i], round, this.t("question_of", { n: i + 1, total })))}
      </div>`;
    }
    const index: number = this.state.index;
    const question = questions[index];
    const answers: (number | null)[] = this.state.answers;
    const mine = this.seat === null ? null : answers[this.seat];
    const changed: boolean[] = this.state.changed ?? [];
    // An answer may be changed once, until everyone has answered.
    const canChange = this.seat !== null && mine !== null && !changed[this.seat] && !left.includes(this.seat);
    const canAnswer = (this.myTurn && mine === null) || canChange;
    const last = history.length ? history[history.length - 1] : null;
    return html`<div class="panel">
      ${last ? this._review(questions[index - 1], last, this.t("previous")) : ""}
      <div class="muted small center">${this.t("question_of", { n: index + 1, total })}</div>
      <div class="qtext big">${question.text}</div>
      <div class="answers">
        ${question.answers.map(
          (answer, i) => html`<button
            class="answer ${mine === i ? "picked" : ""}"
            ?disabled=${!canAnswer || mine === i}
            @click=${() => this.move({ answer: i })}
          >
            <span class="letter">${LETTERS[i]}</span><span>${answer}</span>
          </button>`,
        )}
      </div>
      ${canChange ? html`<div class="muted small center hint">${this.t("change_once")}</div>` : ""}
      <div class="status-row">
        ${answers.map((answer, seat) =>
          left.includes(seat)
            ? ""
            : html`<span class="pill ${answer !== null ? "done" : ""}">${answer !== null ? "✓ " : ""}${this.seatName(seat)}</span>`,
        )}
      </div>
      ${this.scoreboard(scores, left)}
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
      .wrong {
        color: var(--fc-danger, #e5484d);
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
      .answer:not([disabled]):active {
        transform: scale(0.98);
      }
      .answer[disabled] {
        cursor: default;
      }
      .answer.picked {
        border-color: var(--fc-accent);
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
      .status-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px;
        margin-top: 14px;
      }
      .pill {
        font-size: 13px;
        padding: 3px 10px;
        border-radius: 12px;
        background: var(--fc-surface);
        color: var(--fc-muted);
        max-width: 160px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .pill.done {
        color: var(--fc-accent);
      }
    `,
  ];
}

customElements.define("family-chat-board-quiz", QuizBoard);
