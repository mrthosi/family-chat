import { b as i, a as p } from "./panel-CMh8vGOH.js";
import { B as c, b } from "./common-DVg3UQHk.js";
const e = class e extends c {
  render() {
    const d = this.state.board, n = new Set((this.state.line ?? []).map((s) => s.join(","))), o = this.state.last?.join(",");
    return i`
      <div class="legend">
        ${[0, 1].map((s) => i`<span><i class="disc d${s}"></i> ${this.seatName(s)}</span>`)}
      </div>
      <div class="frame">
        ${d[0].map(
      (s, a) => i`<button
            class="column"
            ?disabled=${!this.myTurn || d[0][a] !== null}
            @click=${() => this.move({ col: a })}
          >
            ${d.map(
        (l, r) => i`<span class="hole">
                  ${l[a] === null ? "" : i`<i
                        class="disc d${l[a]} ${n.has(`${r},${a}`) ? "win" : ""} ${o === `${r},${a}` ? "last" : ""}"
                      ></i>`}
                </span>`
      )}
          </button>`
    )}
      </div>
    `;
  }
};
e.styles = [
  b,
  p`
      :host {
        --p0: #e5484d;
        --p1: #f5c400;
      }
      .frame {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 4px;
        width: 100%;
        max-width: min(480px, calc((100dvh - 260px) * 7 / 6));
        margin: 0 auto;
        padding: 6px;
        border-radius: 12px;
        background: #1f4fbf;
      }
      .column {
        display: grid;
        grid-template-rows: repeat(6, 1fr);
        gap: 4px;
        border-radius: 8px;
      }
      .column:not(:disabled):hover,
      .column:not(:disabled):active {
        background: rgba(255, 255, 255, 0.15);
      }
      .column:disabled {
        cursor: default;
      }
      .hole {
        aspect-ratio: 1;
        border-radius: 50%;
        background: var(--fc-bg);
        display: flex;
      }
      .disc {
        display: inline-block;
        width: 100%;
        height: 100%;
        border-radius: 50%;
      }
      .legend .disc {
        width: 14px;
        height: 14px;
        vertical-align: -2px;
      }
      .d0 {
        background: var(--p0);
      }
      .d1 {
        background: var(--p1);
      }
      .last {
        box-shadow: inset 0 0 0 3px rgba(255, 255, 255, 0.6);
      }
      .win {
        box-shadow: inset 0 0 0 4px #fff;
      }
    `
];
let t = e;
customElements.define("family-chat-board-connect4", t);
