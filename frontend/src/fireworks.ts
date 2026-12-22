// Full-screen fireworks with a greeting. Loaded only when a greeting plays.

import { LitElement, css, html, nothing, type TemplateResult } from "lit";

/** Length of the show and of its parts, in seconds. */
const SHOW_S = 14;
const FADE_OUT_S = 1.2;
const YEAR_AT_S = 2.4;
const YEAR_HOLD_S = 4.6;
const FINALE_S: [number, number] = [9.2, 11.2];
/** Without animation the greeting just stays on screen for this long. */
const STILL_MS = 9000;
/** Older tablets and phones have to keep up. */
const MAX_SPARKS = 1600;
const MAX_YEAR_SPARKS = 420;
const GRAVITY = 90;
/** Average frame time above which the glow is left out, in seconds. */
const SLOW_FRAME_S = 0.04;
const FLASH_S = 0.35;

const COLORS = ["#ff5c8a", "#ffc457", "#62e0ff", "#9d7bff", "#6dffb0", "#ff8a4c", "#ffffff"];
const GOLD = "#ffd98a";

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds until it bursts. */
  fuse: number;
  shape: "ball" | "ring" | "willow" | "heart" | "year";
  color: string;
}

interface Flash {
  x: number;
  y: number;
  age: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
  size: number;
  drag: number;
  /** Where a spark of the year flies to and waits, before it falls. */
  target?: { x: number; y: number };
}

const between = (min: number, max: number): number => min + Math.random() * (max - min);
const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

export class FamilyChatFireworks extends LitElement {
  static properties = {
    year: { attribute: false },
    text: { attribute: false },
  };

  static styles = css`
    :host {
      position: fixed;
      inset: 0;
      z-index: 40;
      overflow: hidden;
      cursor: pointer;
      color: #fff;
      background: linear-gradient(180deg, #050716 0%, #10123a 60%, #2b1650 100%);
      animation: fade-in 0.6s ease-out;
      transition: opacity ${FADE_OUT_S}s ease-in;
    }
    :host([closing]) {
      opacity: 0;
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    .greeting {
      position: absolute;
      left: 0;
      right: 0;
      top: 56%;
      padding: 0 max(24px, 8vw);
      text-align: center;
      text-shadow: 0 2px 14px rgba(5, 7, 22, 0.9), 0 0 3px rgba(5, 7, 22, 0.9);
      animation: rise 1.4s 1s ease-out both;
    }
    .year {
      font-size: clamp(56px, 18vmin, 150px);
      font-weight: 800;
      line-height: 1.1;
      color: #ffd98a;
    }
    h1 {
      margin: 0 0 12px;
      font-size: clamp(32px, 9vmin, 76px);
      line-height: 1.15;
    }
    p {
      margin: 0 auto;
      max-width: 26em;
      font-size: clamp(17px, 3.6vmin, 30px);
      line-height: 1.4;
    }
    @keyframes fade-in {
      from {
        opacity: 0;
      }
    }
    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(24px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .greeting {
        top: 28%;
        animation: none;
      }
    }
  `;

  year!: number;
  text!: { title: string; body: string };

  private _still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private _ctx: CanvasRenderingContext2D | null = null;
  private _width = 0;
  private _height = 0;
  private _frame = 0;
  private _timer?: number;
  private _last = 0;
  /** Seconds of the show played so far; stands still while the page is hidden. */
  private _time = 0;
  private _nextRocket = 0.3;
  private _yearSent = false;
  private _rockets: Rocket[] = [];
  private _sparks: Spark[] = [];
  private _flashes: Flash[] = [];
  /** Fixed stars of the night sky, in fractions of the screen. */
  private _stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() * 0.75, r: between(0.4, 1.3) }));
  /** Lights are drawn bigger on bigger screens. */
  private _scale = 1;
  private _frameTime = 0.016;

  connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("click", this._finish);
    window.addEventListener("keydown", this._onKey);
    window.addEventListener("resize", this._resize);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("click", this._finish);
    window.removeEventListener("keydown", this._onKey);
    window.removeEventListener("resize", this._resize);
    cancelAnimationFrame(this._frame);
    window.clearTimeout(this._timer);
  }

  protected render(): TemplateResult {
    return html`${this._still ? nothing : html`<canvas aria-hidden="true"></canvas>`}
      <div class="greeting" role="status">
        ${this._still ? html`<div class="year">${this.year}</div>` : nothing}
        <h1>${this.text.title}</h1>
        <p>${this.text.body}</p>
      </div>`;
  }

  protected firstUpdated(): void {
    this._ctx = this.renderRoot.querySelector("canvas")?.getContext("2d") ?? null;
    if (!this._ctx) {
      this._timer = window.setTimeout(this._finish, STILL_MS);
      return;
    }
    this._resize();
    this._last = performance.now();
    this._frame = requestAnimationFrame(this._tick);
  }

  private _finish = (): void => {
    this.dispatchEvent(new CustomEvent("fireworks-done"));
  };

  private _onKey = (ev: KeyboardEvent): void => {
    if (ev.key === "Escape") this._finish();
  };

  private _resize = (): void => {
    const canvas = this._ctx?.canvas;
    if (!canvas) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this._width = this.clientWidth;
    this._height = this.clientHeight;
    this._scale = Math.min(2, Math.max(1, Math.min(this._width, this._height) / 400));
    canvas.width = Math.round(this._width * ratio);
    canvas.height = Math.round(this._height * ratio);
    this._ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  private _tick = (now: number): void => {
    // A slow or resumed page continues where it was instead of jumping ahead.
    const elapsed = (now - this._last) / 1000;
    const dt = Math.min(elapsed, 0.05);
    this._frameTime += (Math.min(elapsed, 0.2) - this._frameTime) * 0.1;
    this._last = now;
    this._time += dt;
    if (this._time >= SHOW_S) {
      this._finish();
      return;
    }
    this.toggleAttribute("closing", this._time > SHOW_S - FADE_OUT_S);
    this._launch();
    this._move(dt);
    this._draw();
    this._frame = requestAnimationFrame(this._tick);
  };

  private _launch(): void {
    if (!this._yearSent && this._time >= YEAR_AT_S) {
      this._yearSent = true;
      this._rocket("year", this._width / 2, this._height * 0.3);
    }
    if (this._time < this._nextRocket || this._time > FINALE_S[1]) return;
    const finale = this._time >= FINALE_S[0];
    const shape = pick<Rocket["shape"]>(["ball", "ball", "ball", "ring", "willow", "heart"]);
    this._rocket(shape, this._width * between(0.12, 0.88), this._height * between(0.12, 0.5));
    this._nextRocket = this._time + (finale ? between(0.08, 0.18) : between(0.22, 0.5));
  }

  /** Send up a rocket that slows down and bursts at the given point. */
  private _rocket(shape: Rocket["shape"], x: number, y: number): void {
    const fuse = between(0.9, 1.15);
    const from = x + between(-0.08, 0.08) * this._width;
    this._rockets.push({
      x: from,
      y: this._height,
      vx: (x - from) / fuse,
      // Reaches y with no speed left.
      vy: (-2 * (this._height - y)) / fuse,
      fuse,
      shape,
      color: shape === "willow" || shape === "year" ? GOLD : pick(COLORS),
    });
  }

  private _move(dt: number): void {
    for (const rocket of this._rockets) {
      // Slow down evenly, so that the speed is zero when the fuse ends.
      const slow = Math.max(0, 1 - dt / Math.max(rocket.fuse, dt));
      rocket.x += rocket.vx * dt;
      rocket.y += (rocket.vy * (1 + slow) * dt) / 2;
      rocket.vy *= slow;
      rocket.fuse -= dt;
      if (rocket.fuse <= 0) this._burst(rocket);
    }
    this._rockets = this._rockets.filter((r) => r.fuse > 0);
    for (const spark of this._sparks) {
      spark.age += dt;
      if (spark.target && spark.age < YEAR_HOLD_S) {
        const pull = 1 - Math.exp(-5 * dt);
        spark.x += (spark.target.x - spark.x) * pull;
        spark.y += (spark.target.y - spark.y) * pull;
        continue;
      }
      const drag = Math.exp(-spark.drag * dt);
      spark.vx *= drag;
      spark.vy = spark.vy * drag + GRAVITY * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
    }
    this._sparks = this._sparks.filter((s) => s.age < s.life);
    for (const flash of this._flashes) flash.age += dt;
    this._flashes = this._flashes.filter((f) => f.age < FLASH_S);
  }

  private _burst(rocket: Rocket): void {
    this._flashes.push({ x: rocket.x, y: rocket.y, age: 0, color: rocket.color });
    if (rocket.shape === "year") {
      this._burstYear(rocket);
      return;
    }
    const reach = Math.min(this._width, this._height * 0.8);
    const speed = reach * between(0.42, 0.62);
    const count = rocket.shape === "ball" ? 130 : rocket.shape === "willow" ? 100 : 72;
    const second = rocket.shape === "ball" ? pick(COLORS) : rocket.color;
    for (let i = 0; i < count && this._sparks.length < MAX_SPARKS; i++) {
      const angle = (i / count) * Math.PI * 2;
      let dx = Math.cos(angle);
      let dy = Math.sin(angle);
      if (rocket.shape === "ball" || rocket.shape === "willow") {
        // Spread over the disc, denser at the edge like a sphere seen from afar.
        const radius = Math.pow(Math.random(), 0.4);
        dx *= radius;
        dy *= radius;
      } else if (rocket.shape === "heart") {
        dx = Math.pow(Math.sin(angle), 3);
        dy = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) / 16;
      }
      const willow = rocket.shape === "willow";
      this._sparks.push({
        x: rocket.x,
        y: rocket.y,
        vx: dx * speed,
        vy: dy * speed,
        age: 0,
        life: willow ? between(2, 2.8) : between(1.3, 2.1),
        color: i % 2 ? rocket.color : second,
        size: (willow ? 1.7 : 2.4) * this._scale,
        drag: willow ? 1.7 : 2.2,
      });
    }
  }

  /** The big one: its sparks form the number of the year for a while. */
  private _burstYear(rocket: Rocket): void {
    const { points, step } = this._yearPoints();
    for (const target of points) {
      this._sparks.push({
        x: rocket.x,
        y: rocket.y,
        vx: between(-25, 25),
        vy: between(-30, 10),
        age: 0,
        life: YEAR_HOLD_S + between(0.7, 1.6),
        color: Math.random() < 0.8 ? GOLD : "#ffffff",
        size: step * 0.5,
        drag: 0.5,
        target,
      });
    }
  }

  /** Points on the digits of the year, evenly spread. */
  private _yearPoints(): { points: { x: number; y: number }[]; step: number } {
    const label = String(this.year);
    const size = Math.round(Math.min(this._width * 0.34, this._height * 0.3));
    const canvas = document.createElement("canvas");
    canvas.width = size * 3;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { points: [], step: 1 };
    ctx.font = `800 ${size}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, canvas.width / 2, canvas.height / 2);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const inside = (x: number, y: number): boolean => data[(y * canvas.width + x) * 4 + 3] > 128;
    let area = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) area++;
    const step = Math.max(3, Math.ceil(Math.sqrt(area / MAX_YEAR_SPARKS)));
    const points: { x: number; y: number }[] = [];
    for (let y = 0; y < canvas.height; y += step) {
      for (let x = 0; x < canvas.width; x += step) {
        if (!inside(x, y)) continue;
        points.push({
          x: this._width / 2 + x - canvas.width / 2,
          y: this._height * 0.3 + y - canvas.height / 2,
        });
      }
    }
    return { points, step };
  }

  private _draw(): void {
    const ctx = this._ctx!;
    ctx.clearRect(0, 0, this._width, this._height);
    ctx.fillStyle = "#ffffff";
    for (const star of this._stars) {
      ctx.globalAlpha = 0.45 + 0.25 * Math.sin(this._time * 2 + star.x * 40);
      ctx.beginPath();
      ctx.arc(star.x * this._width, star.y * this._height, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Overlapping sparks add up to a brighter light.
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    // Each burst lights up the sky around it for a moment.
    for (const flash of this._flashes) {
      const radius = Math.min(this._width, this._height) * 0.45;
      const light = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, radius);
      light.addColorStop(0, flash.color);
      light.addColorStop(1, "transparent");
      ctx.globalAlpha = 0.4 * (1 - flash.age / FLASH_S);
      ctx.fillStyle = light;
      ctx.fillRect(flash.x - radius, flash.y - radius, radius * 2, radius * 2);
    }
    for (const rocket of this._rockets) {
      this._line(rocket.x, rocket.y, rocket.vx, rocket.vy, 0.05, GOLD, 2.4 * this._scale, 0.9);
    }
    for (const spark of this._sparks) {
      const left = 1 - spark.age / spark.life;
      if (spark.target && spark.age < YEAR_HOLD_S) {
        const { x, y } = spark.target;
        const twinkle = 0.85 + 0.15 * Math.sin(spark.age * 9 + x + y);
        this._line(spark.x, spark.y, (x - spark.x) * 5, (y - spark.y) * 5, 0.04, spark.color, spark.size, twinkle);
      } else {
        const alpha = spark.target ? Math.min(1, left * 4) : Math.min(1, left * 1.6);
        this._line(spark.x, spark.y, spark.vx, spark.vy, 0.09, spark.color, spark.size, alpha);
      }
    }
    ctx.globalAlpha = 1;
  }

  /** A light with a tail as long as it travels in `tail` seconds. */
  private _line(
    x: number,
    y: number,
    vx: number,
    vy: number,
    tail: number,
    color: string,
    size: number,
    alpha: number,
  ): void {
    const ctx = this._ctx!;
    ctx.strokeStyle = color;
    // A wide faint stroke under the bright one makes the glow.
    const strokes = [[size, 1]];
    if (this._frameTime < SLOW_FRAME_S) strokes.unshift([size * 3.2, 0.18]);
    for (const [width, strength] of strokes) {
      ctx.lineWidth = width;
      ctx.globalAlpha = Math.max(0, alpha) * strength;
      ctx.beginPath();
      ctx.moveTo(x, y);
      // The extra bit draws a dot when the light stands still.
      ctx.lineTo(x - vx * tail, y - vy * tail + 0.01);
      ctx.stroke();
    }
  }
}

customElements.define("family-chat-fireworks", FamilyChatFireworks);
