import { describe, expect, it } from "vitest";
import { initials, isEmojiOnly, linkify, parseDelivery, splitSnippet } from "./util";
import { resolveLanguage, translator } from "./i18n";

describe("linkify", () => {
  it("finds links without trailing punctuation", () => {
    expect(linkify("see https://example.com/a, ok")).toEqual([
      { text: "see " },
      { text: "https://example.com/a", href: "https://example.com/a" },
      { text: ", ok" },
    ]);
  });
  it("ignores javascript: urls", () => {
    expect(linkify("javascript:alert(1)")).toEqual([{ text: "javascript:alert(1)" }]);
  });
});

describe("helpers", () => {
  it("detects emoji-only messages", () => {
    expect(isEmojiOnly("😂")).toBe(true);
    expect(isEmojiOnly("👍🏽❤️")).toBe(true);
    expect(isEmojiOnly("ok 👍")).toBe(false);
  });
  it("builds initials", () => {
    expect(initials("Kiss Clara")).toBe("KC");
    expect(initials("roli")).toBe("R");
  });
});

describe("i18n", () => {
  it("follows Hungarian and falls back to English", () => {
    expect(resolveLanguage("hu")).toBe("hu");
    expect(resolveLanguage("de-AT")).toBe("en");
    expect(translator("hu")("typing_one", { name: "Anna" })).toBe("Anna éppen ír…");
    expect(translator("fr")("send")).toBe("Send");
  });
});

describe("parseDelivery", () => {
  it("reads silent and urgent commands", () => {
    expect(parseDelivery("/silent hi")).toEqual({ delivery: "silent", text: "hi" });
    expect(parseDelivery("/Csendes  alszom")).toEqual({ delivery: "silent", text: "alszom" });
    expect(parseDelivery("/sos Hívj fel!")).toEqual({ delivery: "urgent", text: "Hívj fel!" });
    expect(parseDelivery("/sürgős gyere")).toEqual({ delivery: "urgent", text: "gyere" });
    expect(parseDelivery("/sos")).toEqual({ delivery: "urgent", text: "" });
  });

  it("leaves other text alone", () => {
    expect(parseDelivery("hello /sos")).toEqual({ delivery: "normal", text: "hello /sos" });
    expect(parseDelivery("/sosem")).toEqual({ delivery: "normal", text: "/sosem" });
    expect(parseDelivery("/usr/bin")).toEqual({ delivery: "normal", text: "/usr/bin" });
  });
});

describe("splitSnippet", () => {
  it("marks matched words", () => {
    expect(splitSnippet("\u0002Pizza\u0003 szombaton")).toEqual([
      { text: "Pizza", hit: true },
      { text: " szombaton", hit: false },
    ]);
    expect(splitSnippet("no hit")).toEqual([{ text: "no hit", hit: false }]);
  });
});
