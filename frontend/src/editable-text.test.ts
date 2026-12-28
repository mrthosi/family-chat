import { describe, expect, it } from "vitest";
import { editableText } from "./util";

const el = (nodeName: string, ...children: (string | object)[]): Node =>
  ({
    nodeName,
    childNodes: children.map((c) => (typeof c === "string" ? { nodeName: "#text", data: c, childNodes: [] } : c)),
  }) as unknown as Node;
const br = el("BR");

describe("editableText", () => {
  it("reads plain text and line breaks", () => {
    expect(editableText(el("DIV"))).toBe("");
    expect(editableText(el("DIV", br))).toBe("");
    expect(editableText(el("DIV", "a\nb"))).toBe("a\nb");
    expect(editableText(el("DIV", "a", br, "b"))).toBe("a\nb");
    expect(editableText(el("DIV", "a\n\n"))).toBe("a\n");
  });

  it("reads one line per div, also empty ones", () => {
    expect(editableText(el("DIV", "x", el("DIV", "y"), el("DIV", br), el("DIV", br), el("DIV", "z")))).toBe("x\ny\n\n\nz");
    expect(editableText(el("DIV", el("DIV", br), el("DIV", "y")))).toBe("\ny");
  });

  it("drops markup and non-breaking spaces", () => {
    expect(editableText(el("DIV", "a\u00a0", el("B", "b")))).toBe("a b");
  });
});
