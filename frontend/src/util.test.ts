import { describe, expect, it } from "vitest";
import { hassChanged, initials, isEmojiOnly, isFireworksCommand, isHeif, isHeifHeader, isListId, isVisualMedia, linkify, matchItems, normalizeItem, parseDelivery, parseListCommand, parsePollCommand, splitSnippet } from "./util";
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

describe("hassChanged", () => {
  const connection = {} as never;
  const base = { connection, connected: true, language: "hu", locale: { language: "hu" }, themes: { darkMode: true } };
  const hass = (extra: Record<string, unknown> = {}) => ({ ...base, states: {}, ...extra }) as never;

  it("ignores state-only updates", () => {
    expect(hassChanged(hass(), hass({ states: { "sensor.x": {} } }))).toBe(false);
  });

  it("reacts to what the panel uses", () => {
    expect(hassChanged(hass(), undefined)).toBe(true);
    expect(hassChanged(hass({ connected: false }), hass())).toBe(true);
    expect(hassChanged(hass({ connection: {} }), hass())).toBe(true);
    expect(hassChanged(hass({ locale: { language: "en" } }), hass())).toBe(true);
    expect(hassChanged(hass({ themes: { darkMode: false } }), hass())).toBe(true);
  });
});

describe("parseListCommand", () => {
  it("reads /lista and /list", () => {
    expect(parseListCommand("/lista tej, kenyér")).toBe("tej, kenyér");
    expect(parseListCommand("  /List milk ")).toBe("milk");
    expect(parseListCommand("/lista")).toBe("");
    expect(parseListCommand("/listak")).toBeNull();
    expect(parseListCommand("lista tej")).toBeNull();
    expect(parseListCommand("/sos help")).toBeNull();
  });
  it("tells list routes from conversations", () => {
    expect(isListId("todo.shopping_list")).toBe(true);
    expect(isListId("wall")).toBe(false);
    expect(isListId(null)).toBe(false);
  });
});

describe("parsePollCommand", () => {
  it("reads /szavazás and /poll with an optional title", () => {
    expect(parsePollCommand("/szavazás Jövő heti ebédek")).toBe("Jövő heti ebédek");
    expect(parsePollCommand("/Szavazas")).toBe("");
    expect(parsePollCommand("/poll Movie?")).toBe("Movie?");
    expect(parsePollCommand("/polls")).toBeNull();
    expect(parsePollCommand("szavazás")).toBeNull();
  });
});

describe("isFireworksCommand", () => {
  it("accepts only the bare command, with or without accents", () => {
    for (const text of ["/tűzijáték", " /Tuzijatek ", "/fireworks", "/TŰZIJÁTÉK"]) {
      expect(isFireworksCommand(text)).toBe(true);
    }
    for (const text of ["tűzijáték", "/tűzijáték este", "/lista tűzijáték"]) {
      expect(isFireworksCommand(text)).toBe(false);
    }
  });
});

describe("list item matching", () => {
  it("ignores case, accents and spaces", () => {
    expect(normalizeItem("  Tejföl  ZSÍROS ")).toBe("tejfol zsiros");
    expect(normalizeItem("Őszibarack")).toBe("oszibarack");
  });
  it("suggests items that start with or contain the typed text", () => {
    const items = [{ summary: "Zsíros tejföl" }, { summary: "Tej" }, { summary: "Kenyér" }, { summary: "Kecsketej" }];
    expect(matchItems(items, "tej").map((i) => i.summary)).toEqual(["Zsíros tejföl", "Tej", "Kecsketej"]);
    expect(matchItems(items, "KENYER").map((i) => i.summary)).toEqual(["Kenyér"]);
    expect(matchItems(items, "t")).toEqual([]);
  });
});

describe("HEIC detection", () => {
  const header = (brand: string) => new Uint8Array([0, 0, 0, 24, ...[..."ftyp" + brand].map((c) => c.charCodeAt(0))]);

  it("recognises HEIF brands in the file header", () => {
    expect(isHeifHeader(header("heic"))).toBe(true);
    expect(isHeifHeader(header("mif1"))).toBe(true);
    expect(isHeifHeader(header("isom"))).toBe(false);
    expect(isHeifHeader(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(false);
  });

  it("uses the type, the name or the header", async () => {
    expect(await isHeif(new File([new Uint8Array(4)], "a.jpg", { type: "image/heic" }))).toBe(true);
    expect(await isHeif(new File([new Uint8Array(4)], "IMG_1.HEIC"))).toBe(true);
    expect(await isHeif(new File([header("heix")], "photo"))).toBe(true);
    expect(await isHeif(new File([header("heic")], "x.jpg", { type: "image/jpeg" }))).toBe(false);
  });

  it("lists only browser-viewable media as pictures", () => {
    expect(isVisualMedia("image/jpeg")).toBe(true);
    expect(isVisualMedia("video/mp4")).toBe(true);
    expect(isVisualMedia("image/heic")).toBe(false);
  });
});
