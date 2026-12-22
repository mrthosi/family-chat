import { describe, expect, it } from "vitest";
import { builtinStyle, contrast, hexToHsl, hslToHex, isDarkStyle, mix, textOn, themeVars } from "./themes";
import type { ThemeStyle } from "./types";

const base = builtinStyle("classic", false);

describe("theme colors", () => {
  it("converts between hex and hsl", () => {
    expect(hexToHsl("#ff0000")).toEqual([0, 100, 50]);
    expect(hslToHex([120, 100, 50])).toBe("#00ff00");
    expect(hslToHex([0, 0, 100])).toBe("#ffffff");
    expect(hexToHsl(hslToHex([283, 64, 41]))).toEqual([283, 64, 41]);
  });

  it("mixes and picks a readable text color", () => {
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(textOn("#0a84ff")).toBe("#ffffff");
    expect(textOn("#ffe600")).toBe("#111111");
  });

  it("decides light or dark from the chat background", () => {
    expect(isDarkStyle(base)).toBe(false);
    expect(isDarkStyle(builtinStyle("midnight", false))).toBe(true);
  });

  it("keeps every text readable whatever colors are chosen", () => {
    const colors = ["#000000", "#ffffff", "#808080", "#ffe600", "#ff2d55", "#0a84ff", "#103010", "#767676"];
    for (const a of colors) {
      for (const b of colors) {
        const style: ThemeStyle = { ...base, accent: a, header: b, out: a, out2: b, in: b, background: b };
        const vars = themeVars(style);
        const check = (fg: string, bg: string, min: number) =>
          expect(contrast(vars[fg], vars[bg]), `${fg} on ${bg}, ${a} ${b}`).toBeGreaterThanOrEqual(min);
        check("--fc-text", "--fc-bg", 7);
        check("--fc-text", "--fc-surface", 7);
        check("--fc-muted", "--fc-bg", 4);
        check("--fc-muted", "--fc-surface", 4);
        check("--fc-chat-muted", "--fc-chat-bg", 4);
        check("--fc-chat-link", "--fc-chat-bg", 4);
        check("--fc-accent", "--fc-bg", 3);
        check("--fc-accent-fg", "--fc-accent", 3);
        check("--fc-header-fg", "--fc-header-bg", 3);
        check("--fc-in-fg", "--fc-in-bg", 3);
        for (const end of vars["--fc-out-bg"].match(/#[0-9a-f]{6}/g)!) {
          expect(contrast(vars["--fc-out-fg"], end), `out ${a} ${b}`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
});
