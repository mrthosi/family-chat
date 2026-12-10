import { describe, expect, it } from "vitest";
import { initials, isEmojiOnly, linkify } from "./util";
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
