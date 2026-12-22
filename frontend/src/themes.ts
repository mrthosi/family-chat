import type { BuiltinTheme, ThemeStyle } from "./types";

// Themes people make themselves. The author picks a handful of colors; every
// other color of the chat is derived from them so that text stays readable.

export const CUSTOM_THEME_PREFIX = "custom:";
export const MAX_THEME_RADIUS = 24;
export const MAX_THEME_NAME_LENGTH = 40;

type Rgb = [number, number, number];
export type Hsl = [h: number, s: number, l: number];

const WHITE = "#ffffff";
const INK = "#111111";

function toRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;
}

/** Blend two colors; amount 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, amount: number): string {
  const [x, y] = [toRgb(a), toRgb(b)];
  return toHex(x.map((c, i) => c + (y[i] - c) * amount) as Rgb);
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 (same) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function worstContrast(color: string, backgrounds: string[]): number {
  return Math.min(...backgrounds.map((b) => contrast(color, b)));
}

/** White or near-black text for the backgrounds; white wins when it is good enough. */
export function textOn(...backgrounds: string[]): string {
  const white = worstContrast(WHITE, backgrounds);
  return white >= 3 || white >= worstContrast(INK, backgrounds) ? WHITE : INK;
}

/** Move a color towards `target` until it stands out from the backgrounds. */
function legible(color: string, target: string, min: number, ...backgrounds: string[]): string {
  for (let step = 0; step < 20; step++) {
    const candidate = mix(color, target, step / 20);
    if (worstContrast(candidate, backgrounds) >= min) return candidate;
  }
  return target;
}

/** Whether a theme is a dark one; its chat background decides. */
export function isDarkStyle(style: ThemeStyle): boolean {
  return luminance(style.background) < 0.18;
}

/** The CSS variables (see styles.ts) of a user-made theme. */
export function themeVars(style: ThemeStyle): Record<string, string> {
  const dark = isDarkStyle(style);
  const text = dark ? "#f5f5f7" : INK;
  const bg = dark ? mix(style.background, "#000000", 0.35) : mix(style.background, WHITE, 0.7);
  const surface = mix(bg, text, 0.07);
  const accent = legible(style.accent, text, 3, bg, surface);
  const chat = style.background;
  const onChat = contrast(WHITE, chat) >= contrast(INK, chat) ? WHITE : INK;

  // Text must be readable along the whole gradient: if its ends are too far
  // apart, the second color gives way.
  let out2 = style.out2 ?? style.out;
  for (let step = 1; step <= 10 && worstContrast(textOn(style.out, out2), [style.out, out2]) < 3; step++) {
    out2 = mix(style.out2 ?? style.out, style.out, step / 10);
  }

  const patterns = {
    none: ["none", "auto"],
    dots: [`radial-gradient(${onChat}12 1.2px, transparent 1.3px)`, "18px 18px"],
    glow: [
      `radial-gradient(circle at 15% 0%, ${style.accent}38, transparent 50%), ` +
        `radial-gradient(circle at 90% 100%, ${style.out2 ?? style.out}30, transparent 50%)`,
      "100% 100%",
    ],
  };
  const [pattern, patternSize] = patterns[style.pattern] ?? patterns.none;

  return {
    "--fc-radius": `${style.radius}px`,
    "--fc-bg": bg,
    "--fc-surface": surface,
    "--fc-header-bg": style.header,
    "--fc-header-fg": textOn(style.header),
    "--fc-text": text,
    "--fc-muted": legible(mix(text, bg, 0.45), text, 4, bg, surface),
    "--fc-divider": mix(bg, text, 0.16),
    "--fc-accent": accent,
    "--fc-accent-fg": textOn(accent),
    "--fc-out-bg": out2 === style.out ? style.out : `linear-gradient(135deg, ${style.out}, ${out2})`,
    "--fc-out-fg": textOn(style.out, out2),
    "--fc-in-bg": style.in,
    "--fc-in-fg": textOn(style.in),
    "--fc-chat-bg": style.background,
    "--fc-chat-pattern": pattern,
    "--fc-chat-pattern-size": patternSize,
    "--fc-chat-muted": legible(mix(onChat, style.background, 0.4), onChat, 4, style.background),
    "--fc-chat-link": legible(style.accent, onChat, 4, style.background),
    "--fc-composer-bg": surface,
    "--fc-unread": accent,
    "--fc-unread-fg": textOn(accent),
  };
}

/** The same variables as an inline style, for previews. */
export function themeCss(style: ThemeStyle): string {
  return Object.entries(themeVars(style))
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
}

/** The looks of the built-in themes, to start an own theme from. */
export function builtinStyle(theme: BuiltinTheme, dark: boolean): ThemeStyle {
  if (theme === "midnight") {
    return {
      accent: "#8b7cff",
      header: "#0d0f1a",
      out: "#7b5cff",
      out2: "#c053ff",
      in: "#23273d",
      background: "#0d0f1a",
      pattern: "glow",
      radius: 20,
    };
  }
  if (theme === "green") {
    return {
      accent: "#00a884",
      header: dark ? "#202c33" : "#008069",
      out: dark ? "#005c4b" : "#d9fdd3",
      out2: null,
      in: dark ? "#202c33" : "#ffffff",
      background: dark ? "#0b141a" : "#efeae2",
      pattern: "dots",
      radius: 10,
    };
  }
  return {
    accent: "#0a84ff",
    header: dark ? "#161618" : "#f9f9fb",
    out: "#0a84ff",
    out2: null,
    in: dark ? "#26252a" : "#e9e9eb",
    background: dark ? "#000000" : "#ffffff",
    pattern: "none",
    radius: 18,
  };
}

/** Hue 0-360, saturation and lightness 0-100. */
export function hexToHsl(hex: string): Hsl {
  const [r, g, b] = toRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  if (!delta) return [0, 0, Math.round(l * 100)];
  const s = delta / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return [Math.round(h * 60) % 360, Math.round(s * 100), Math.round(l * 100)];
}

export function hslToHex([h, s, l]: Hsl): string {
  const light = l / 100;
  const a = (s / 100) * Math.min(light, 1 - light);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return 255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return toHex([channel(0), channel(8), channel(4)]);
}
