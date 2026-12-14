import { b as i, a as m } from "./panel-Ce12NWPE.js";
import { B as x, b as f } from "./common-C-iyAlp8.js";
const a = { rock: "✊", paper: "✋", scissors: "✌️" }, g = ["rock", "paper", "scissors"], c = class c extends x {
  render() {
    const p = this.state.picks, l = this.state.scores, r = this.state.history, s = this.seat, e = s === null ? 1 : 1 - s, n = s === null ? null : p[s], h = Math.floor(this.state.rounds / 2) + 1;
    return i`
      <div class="score">
        <span>${this.seatName(s ?? 0)}</span>
        <b>${this.t("score", { a: l[s ?? 0], b: l[e] })}</b>
        <span>${this.seatName(e)}</span>
      </div>
      <p class="note">${this.t("first_to", { n: h })}</p>
      ${this.active && s !== null ? n ? i`<p class="wait">
              ${this.t("you_chose", { choice: `${a[n]} ${this.t(n)}`, name: this.seatName(e) })}
            </p>` : i`<p class="prompt">${this.t("choose")}</p>
              <div class="choices">
                ${g.map(
      (t) => i`<button @click=${() => this.move({ choice: t })}>
                    <span>${a[t]}</span>${this.t(t)}
                  </button>`
    )}
              </div>
              ${p[e] ? i`<p class="note">${this.t("they_chose", { name: this.seatName(e) })}</p>` : ""}` : ""}
      <ol class="history">
        ${[...r].reverse().map(
      (t, d) => i`<li class=${t[2] === null ? "tie" : t[2] === s ? "won" : "lost"}>
            <span>${this.t("round", { n: r.length - d })}</span>
            <span class="pair">${a[t[s ?? 0]]} – ${a[t[e]]}</span>
            <span>${t[2] === null ? this.t("tie") : this.seatName(t[2])}</span>
          </li>`
    )}
      </ol>
    `;
  }
};
c.styles = [
  f,
  m`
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
    `
];
let o = c;
customElements.define("family-chat-board-rps", o);
