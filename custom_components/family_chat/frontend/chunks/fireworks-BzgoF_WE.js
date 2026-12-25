import { i as A, a as E, A as y, b as m } from "./panel-BxOQVzuP.js";
const w = 14, v = 1.2, R = 2.4, g = 4.6, M = [9.2, 11.2], z = 9e3, L = 1600, T = 420, C = 90, P = 0.04, b = 0.35, k = ["#ff5c8a", "#ffc457", "#62e0ff", "#9d7bff", "#6dffb0", "#ff8a4c", "#ffffff"], p = "#ffd98a", r = (_, i) => _ + Math.random() * (i - _), x = (_) => _[Math.floor(Math.random() * _.length)], d = class d extends A {
  constructor() {
    super(...arguments), this._still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, this._ctx = null, this._width = 0, this._height = 0, this._frame = 0, this._last = 0, this._time = 0, this._nextRocket = 0.3, this._yearSent = !1, this._rockets = [], this._sparks = [], this._flashes = [], this._stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() * 0.75, r: r(0.4, 1.3) })), this._scale = 1, this._frameTime = 0.016, this._finish = () => {
      this.dispatchEvent(new CustomEvent("fireworks-done"));
    }, this._onKey = (i) => {
      i.key === "Escape" && this._finish();
    }, this._resize = () => {
      const i = this._ctx?.canvas;
      if (!i) return;
      const t = Math.min(window.devicePixelRatio || 1, 2);
      this._width = this.clientWidth, this._height = this.clientHeight, this._scale = Math.min(2, Math.max(1, Math.min(this._width, this._height) / 400)), i.width = Math.round(this._width * t), i.height = Math.round(this._height * t), this._ctx.setTransform(t, 0, 0, t, 0, 0);
    }, this._tick = (i) => {
      const t = (i - this._last) / 1e3, s = Math.min(t, 0.05);
      if (this._frameTime += (Math.min(t, 0.2) - this._frameTime) * 0.1, this._last = i, this._time += s, this._time >= w) {
        this._finish();
        return;
      }
      this.toggleAttribute("closing", this._time > w - v), this._launch(), this._move(s), this._draw(), this._frame = requestAnimationFrame(this._tick);
    };
  }
  connectedCallback() {
    super.connectedCallback(), this.addEventListener("click", this._finish), window.addEventListener("keydown", this._onKey), window.addEventListener("resize", this._resize);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this.removeEventListener("click", this._finish), window.removeEventListener("keydown", this._onKey), window.removeEventListener("resize", this._resize), cancelAnimationFrame(this._frame), window.clearTimeout(this._timer);
  }
  render() {
    return m`${this._still ? y : m`<canvas aria-hidden="true"></canvas>`}
      <div class="greeting" role="status">
        ${this._still ? m`<div class="year">${this.year}</div>` : y}
        <h1>${this.text.title}</h1>
        <p>${this.text.body}</p>
      </div>`;
  }
  firstUpdated() {
    if (this._ctx = this.renderRoot.querySelector("canvas")?.getContext("2d") ?? null, !this._ctx) {
      this._timer = window.setTimeout(this._finish, z);
      return;
    }
    this._resize(), this._last = performance.now(), this._frame = requestAnimationFrame(this._tick);
  }
  _launch() {
    if (!this._yearSent && this._time >= R && (this._yearSent = !0, this._rocket("year", this._width / 2, this._height * 0.3)), this._time < this._nextRocket || this._time > M[1]) return;
    const i = this._time >= M[0], t = x(["ball", "ball", "ball", "ring", "willow", "heart"]);
    this._rocket(t, this._width * r(0.12, 0.88), this._height * r(0.12, 0.5)), this._nextRocket = this._time + (i ? r(0.08, 0.18) : r(0.22, 0.5));
  }
  /** Send up a rocket that slows down and bursts at the given point. */
  _rocket(i, t, s) {
    const e = r(0.9, 1.15), a = t + r(-0.08, 0.08) * this._width;
    this._rockets.push({
      x: a,
      y: this._height,
      vx: (t - a) / e,
      // Reaches y with no speed left.
      vy: -2 * (this._height - s) / e,
      fuse: e,
      shape: i,
      color: i === "willow" || i === "year" ? p : x(k)
    });
  }
  _move(i) {
    for (const t of this._rockets) {
      const s = Math.max(0, 1 - i / Math.max(t.fuse, i));
      t.x += t.vx * i, t.y += t.vy * (1 + s) * i / 2, t.vy *= s, t.fuse -= i, t.fuse <= 0 && this._burst(t);
    }
    this._rockets = this._rockets.filter((t) => t.fuse > 0);
    for (const t of this._sparks) {
      if (t.age += i, t.target && t.age < g) {
        const e = 1 - Math.exp(-5 * i);
        t.x += (t.target.x - t.x) * e, t.y += (t.target.y - t.y) * e;
        continue;
      }
      const s = Math.exp(-t.drag * i);
      t.vx *= s, t.vy = t.vy * s + C * i, t.x += t.vx * i, t.y += t.vy * i;
    }
    this._sparks = this._sparks.filter((t) => t.age < t.life);
    for (const t of this._flashes) t.age += i;
    this._flashes = this._flashes.filter((t) => t.age < b);
  }
  _burst(i) {
    if (this._flashes.push({ x: i.x, y: i.y, age: 0, color: i.color }), i.shape === "year") {
      this._burstYear(i);
      return;
    }
    const s = Math.min(this._width, this._height * 0.8) * r(0.42, 0.62), e = i.shape === "ball" ? 130 : i.shape === "willow" ? 100 : 72, a = i.shape === "ball" ? x(k) : i.color;
    for (let c = 0; c < e && this._sparks.length < L; c++) {
      const o = c / e * Math.PI * 2;
      let f = Math.cos(o), n = Math.sin(o);
      if (i.shape === "ball" || i.shape === "willow") {
        const l = Math.pow(Math.random(), 0.4);
        f *= l, n *= l;
      } else i.shape === "heart" && (f = Math.pow(Math.sin(o), 3), n = -(13 * Math.cos(o) - 5 * Math.cos(2 * o) - 2 * Math.cos(3 * o) - Math.cos(4 * o)) / 16);
      const h = i.shape === "willow";
      this._sparks.push({
        x: i.x,
        y: i.y,
        vx: f * s,
        vy: n * s,
        age: 0,
        life: h ? r(2, 2.8) : r(1.3, 2.1),
        color: c % 2 ? i.color : a,
        size: (h ? 1.7 : 2.4) * this._scale,
        drag: h ? 1.7 : 2.2
      });
    }
  }
  /** The big one: its sparks form the number of the year for a while. */
  _burstYear(i) {
    const { points: t, step: s } = this._yearPoints();
    for (const e of t)
      this._sparks.push({
        x: i.x,
        y: i.y,
        vx: r(-25, 25),
        vy: r(-30, 10),
        age: 0,
        life: g + r(0.7, 1.6),
        color: Math.random() < 0.8 ? p : "#ffffff",
        size: s * 0.5,
        drag: 0.5,
        target: e
      });
  }
  /** Points on the digits of the year, evenly spread. */
  _yearPoints() {
    const i = String(this.year), t = Math.round(Math.min(this._width * 0.34, this._height * 0.3)), s = document.createElement("canvas");
    s.width = t * 3, s.height = t;
    const e = s.getContext("2d", { willReadFrequently: !0 });
    if (!e) return { points: [], step: 1 };
    e.font = `800 ${t}px system-ui, sans-serif`, e.textAlign = "center", e.textBaseline = "middle", e.fillText(i, s.width / 2, s.height / 2);
    const { data: a } = e.getImageData(0, 0, s.width, s.height), c = (h, l) => a[(l * s.width + h) * 4 + 3] > 128;
    let o = 0;
    for (let h = 3; h < a.length; h += 4) a[h] > 128 && o++;
    const f = Math.max(3, Math.ceil(Math.sqrt(o / T))), n = [];
    for (let h = 0; h < s.height; h += f)
      for (let l = 0; l < s.width; l += f)
        c(l, h) && n.push({
          x: this._width / 2 + l - s.width / 2,
          y: this._height * 0.3 + h - s.height / 2
        });
    return { points: n, step: f };
  }
  _draw() {
    const i = this._ctx;
    i.clearRect(0, 0, this._width, this._height), i.fillStyle = "#ffffff";
    for (const t of this._stars)
      i.globalAlpha = 0.45 + 0.25 * Math.sin(this._time * 2 + t.x * 40), i.beginPath(), i.arc(t.x * this._width, t.y * this._height, t.r, 0, Math.PI * 2), i.fill();
    i.globalCompositeOperation = "lighter", i.lineCap = "round";
    for (const t of this._flashes) {
      const s = Math.min(this._width, this._height) * 0.45, e = i.createRadialGradient(t.x, t.y, 0, t.x, t.y, s);
      e.addColorStop(0, t.color), e.addColorStop(1, "transparent"), i.globalAlpha = 0.4 * (1 - t.age / b), i.fillStyle = e, i.fillRect(t.x - s, t.y - s, s * 2, s * 2);
    }
    for (const t of this._rockets)
      this._line(t.x, t.y, t.vx, t.vy, 0.05, p, 2.4 * this._scale, 0.9);
    for (const t of this._sparks) {
      const s = 1 - t.age / t.life;
      if (t.target && t.age < g) {
        const { x: e, y: a } = t.target, c = 0.85 + 0.15 * Math.sin(t.age * 9 + e + a);
        this._line(t.x, t.y, (e - t.x) * 5, (a - t.y) * 5, 0.04, t.color, t.size, c);
      } else {
        const e = t.target ? Math.min(1, s * 4) : Math.min(1, s * 1.6);
        this._line(t.x, t.y, t.vx, t.vy, 0.09, t.color, t.size, e);
      }
    }
    i.globalAlpha = 1;
  }
  /** A light with a tail as long as it travels in `tail` seconds. */
  _line(i, t, s, e, a, c, o, f) {
    const n = this._ctx;
    n.strokeStyle = c;
    const h = [[o, 1]];
    this._frameTime < P && h.unshift([o * 3.2, 0.18]);
    for (const [l, S] of h)
      n.lineWidth = l, n.globalAlpha = Math.max(0, f) * S, n.beginPath(), n.moveTo(i, t), n.lineTo(i - s * a, t - e * a + 0.01), n.stroke();
  }
};
d.properties = {
  year: { attribute: !1 },
  text: { attribute: !1 }
}, d.styles = E`
    :host {
      position: fixed;
      inset: 0;
      z-index: 40;
      overflow: hidden;
      cursor: pointer;
      color: #fff;
      background: linear-gradient(180deg, #050716 0%, #10123a 60%, #2b1650 100%);
      animation: fade-in 0.6s ease-out;
      transition: opacity ${v}s ease-in;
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
let u = d;
customElements.define("family-chat-fireworks", u);
export {
  u as FamilyChatFireworks
};
