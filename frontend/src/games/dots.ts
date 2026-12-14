import { css, html, svg, type SVGTemplateResult, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

class DotsBoard extends BoardElement {
  private _line(kind: "h" | "v", r: number, c: number, owner: number | null, last: boolean): SVGTemplateResult {
    const [x1, y1, x2, y2] = kind === "h" ? [c, r, c + 1, r] : [c, r, c, r + 1];
    const free = owner === null;
    return svg`<g class="line ${free ? "free" : `p${owner}`} ${last ? "last" : ""} ${free && this.myTurn ? "playable" : ""}"
      @click=${() => free && this.myTurn && this.move({ dir: kind, row: r, col: c })}>
      <line class="hit" x1=${x1} y1=${y1} x2=${x2} y2=${y2}></line>
      <line class="stroke" x1=${x1} y1=${y1} x2=${x2} y2=${y2}></line>
    </g>`;
  }

  protected render(): TemplateResult {
    const n: number = this.state.size;
    const h: (number | null)[][] = this.state.h;
    const v: (number | null)[][] = this.state.v;
    const boxes: (number | null)[][] = this.state.boxes;
    const last: [string, number, number] | null = this.state.last;
    const isLast = (kind: string, r: number, c: number) => !!last && last[0] === kind && last[1] === r && last[2] === c;
    const scores: number[] = this.state.scores;
    const pad = 0.35;
    return html`
      <div class="legend">
        ${[0, 1].map((seat) => html`<span class="s${seat}"><i></i> ${this.seatName(seat)}: <b>${scores[seat]}</b></span>`)}
      </div>
      <svg viewBox="${-pad} ${-pad} ${n + 2 * pad} ${n + 2 * pad}">
        ${boxes.flatMap((row, r) =>
          row.map((owner, c) =>
            owner === null ? svg`` : svg`<rect class="box p${owner}" x=${c + 0.08} y=${r + 0.08} width="0.84" height="0.84" rx="0.08"></rect>`,
          ),
        )}
        ${h.flatMap((row, r) => row.map((owner, c) => this._line("h", r, c, owner, isLast("h", r, c))))}
        ${v.flatMap((row, r) => row.map((owner, c) => this._line("v", r, c, owner, isLast("v", r, c))))}
        ${Array.from({ length: n + 1 }, (_, r) =>
          Array.from({ length: n + 1 }, (_, c) => svg`<circle class="dot" cx=${c} cy=${r} r="0.09"></circle>`),
        )}
      </svg>
    `;
  }

  static styles = [
    boardStyles,
    css`
      svg {
        display: block;
        width: 100%;
        max-width: min(480px, calc(100dvh - 260px));
        margin: 0 auto;
        touch-action: manipulation;
      }
      .legend i {
        display: inline-block;
        width: 12px;
        height: 12px;
        border-radius: 3px;
        vertical-align: -1px;
      }
      .s0 i {
        background: var(--p0);
      }
      .s1 i {
        background: var(--p1);
      }
      .dot {
        fill: var(--fc-text);
      }
      .hit {
        stroke: transparent;
        stroke-width: 0.32;
      }
      .stroke {
        stroke-width: 0.09;
        stroke-linecap: round;
      }
      .free .stroke {
        stroke: var(--fc-divider);
        stroke-width: 0.04;
        stroke-dasharray: 0.08 0.08;
      }
      .playable {
        cursor: pointer;
      }
      .playable:hover .stroke {
        stroke: var(--fc-muted);
        stroke-dasharray: none;
      }
      .p0 .stroke {
        stroke: var(--p0);
      }
      .p1 .stroke {
        stroke: var(--p1);
      }
      .last .stroke {
        stroke-width: 0.14;
      }
      .box.p0 {
        fill: color-mix(in srgb, var(--p0) 30%, transparent);
      }
      .box.p1 {
        fill: color-mix(in srgb, var(--p1) 30%, transparent);
      }
    `,
  ];
}

customElements.define("family-chat-board-dots", DotsBoard);
