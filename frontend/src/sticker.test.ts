import { describe, expect, it } from "vitest";
import { isAnimated, stripMetadata } from "./sticker";

const text = (value: string) => [...value].map((c) => c.charCodeAt(0));
const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const le32 = (n: number) => be32(n).reverse();

function png(...parts: [string, number[]][]): Uint8Array {
  return new Uint8Array([
    ...[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    ...parts.flatMap(([type, data]) => [...be32(data.length), ...text(type), ...data, 0, 0, 0, 0]),
  ]);
}

function webp(...parts: [string, number[]][]): Uint8Array {
  const body = parts.flatMap(([type, data]) => [
    ...text(type),
    ...le32(data.length),
    ...data,
    ...(data.length % 2 ? [0] : []),
  ]);
  return new Uint8Array([...text("RIFF"), ...le32(body.length + 4), ...text("WEBP"), ...body]);
}

const vp8x = (flags: number): [string, number[]] => ["VP8X", [flags, 0, 0, 0, 1, 0, 0, 1, 0, 0]];

describe("isAnimated", () => {
  it("recognises animated PNG and WebP", () => {
    expect(isAnimated(png(["IHDR", [1]], ["acTL", [1]], ["IDAT", [1]]))).toBe(true);
    expect(isAnimated(webp(vp8x(0x12), ["ANIM", [0, 0]]))).toBe(true);
  });

  it("is false for still pictures and other files", () => {
    expect(isAnimated(png(["IHDR", [1]], ["IDAT", [1]]))).toBe(false);
    expect(isAnimated(webp(vp8x(0x10), ["VP8 ", [0]]))).toBe(false);
    expect(isAnimated(webp(["VP8 ", [2, 2, 2, 2]]))).toBe(false);
    expect(isAnimated(new Uint8Array([1, 2, 3]))).toBe(false);
  });
});

describe("stripMetadata", () => {
  it("drops EXIF and text from a PNG and keeps the rest", () => {
    const file = png(["IHDR", [1]], ["eXIf", [1, 2, 3]], ["tEXt", [4]], ["IDAT", [5]]);
    expect(stripMetadata(file)).toEqual(png(["IHDR", [1]], ["IDAT", [5]]));
  });

  it("drops EXIF and XMP from a WebP and fixes the header", () => {
    const file = webp(vp8x(0x1e), ["ANMF", [7, 7, 7]], ["EXIF", [1, 2, 3]], ["XMP ", [4]]);
    expect(stripMetadata(file)).toEqual(webp(vp8x(0x12), ["ANMF", [7, 7, 7]]));
  });

  it("returns files without metadata unchanged", () => {
    const file = webp(["VP8L", [1, 2]]);
    expect(stripMetadata(file)).toBe(file);
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff]);
    expect(stripMetadata(jpeg)).toBe(jpeg);
  });
});
