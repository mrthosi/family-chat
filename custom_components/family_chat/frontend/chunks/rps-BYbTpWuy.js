import { b as i, a as d } from "./panel-DCRbvG5s.js";
import { B as f, b as x } from "./common-q5dO9cjN.js";
const a = { rock: "✊", paper: "✋", scissors: "✌️" }, y = ["rock", "paper", "scissors"], c = class c extends f {
  render() {
    const p = this.state.picks, l = this.state.scores, r = this.state.history, t = this.seat, e = t === null ? 1 : 1 - t, n = t === null ? null : p[t], h = Math.floor(this.state.rounds / 2) + 1;
    return i`
      <div class="score">
        <span>${this.seatName(t ?? 0)}</span>
        <b>${this.t("score", { a: l[t ?? 0], b: l[e] })}</b>
        <span>${this.seatName(e)}</span>
      </div>
      <p class="note">${this.t("first_to", { n: h })}</p>
      ${this.active && t !== null ? n ? i`<p class="wait">
              ${this.t("you_chose", { choice: `${a[n]} ${this.t(n)}`, name: this.seatName(e) })}
            </p>` : i`<p class="prompt">${this.t("choose")}</p>
              <div class="choices">
                ${y.map(
      (s) => i`<button @click=${() => this.move({ choice: s })}>
                    <span>${a[s]}</span>${this.t(s)}
                  </button>`
    )}
              </div>
              ${p[e] ? i`<p class="note">${this.t("they_chose", { name: this.seatName(e) })}</p>` : ""}` : ""}
      <ol class="history">
        ${[...r].reverse().map(
      (s, m) => i`<li class=${s[2] === null ? "tie" : s[2] === t ? "won" : "lost"}>
            <span>${this.t("round", { n: r.length - m })}</span>
            <span class="pair">${a[s[t ?? 0]]} – ${a[s[e]]}</span>
            <span>${s[2] === null ? this.t("tie") : this.seatName(s[2])}</span>
          </li>`
    )}
      </ol>
    `;
  }
};
c.styles = [
  x,
  d`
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
        display: flex;
        justify-content: space-between;
        padding: 8px 4px;
        border-bottom: 1px solid var(--fc-divider);
        font-size: 14px;
      }
      .history .pair {
        font-size: 20px;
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
