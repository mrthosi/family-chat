import { describe, expect, it } from "vitest";
import { heifExif, jpegExif, uprightExif, withExif } from "./exif";

// 32×16 photos made with Pillow: orientation 6, camera "TestCam", GPS position.
const FIXTURES: Record<string, string> = {
  "exif.jpg":
    "/9j/4AAQSkZJRgABAQAAAQABAAD/4QCoRXhpZgAATU0AKgAAAAgAAwEPAAIAAAAIAAAAMgESAAMAAAABAAYAAIglAAQAAAABAAAAOgAAAABUZXN0Q2FtAAAEAAEAAgAAAAJOAAAAAAIABQAAAAMAAABwAAMAAgAAAAJFAAAAAAQABQAAAAMAAACIAAAAAAAAAC8AAAABAAAAHgAAAAEAAAAAAAAAAQAAABMAAAABAAAAAgAAAAEAAAAAAAAAAf/bAEMACgcHCAcGCggICAsKCgsOGBAODQ0OHRUWERgjHyUkIh8iISYrNy8mKTQpISIwQTE0OTs+Pj4lLkRJQzxINz0+O//bAEMBCgsLDg0OHBAQHDsoIig7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O//AABEIABAAIAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/AOfoooryT9ACiiigD//Z",
  "exif.heic":
    "AAAAHGZ0eXBoZWljAAAAAG1pZjFoZWljbWlhZgAAAcdtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAADRpbG9jAAAAAERAAAIAAQAAAAAB6wABAAAAAAAAADIAAgAAAAACHQABAAAAAAAAAKoAAAA4aWluZgAAAAAAAgAAABVpbmZlAgAAAAABAABodmMxAAAAABVpbmZlAgAAAQACAABFeGlmAAAAAA5waXRtAAAAAAABAAABBmlwcnAAAADlaXBjbwAAAHVodmNDAQNwAAAAkAAAAAAAHvAA/P34+AAADwNgAAEAGEABDAH//wNwAAADAJAAAAMAAAMAHroCQGEAAQApQgEBA3AAAAMAkAAAAwAAAwAeoCCBBZbqrprm4CGgwIAAAAyAAAADAIRiAAEABkQBwXPBiQAAABNjb2xybmNseAABAA0ABoAAAAAUaXNwZQAAAAAAAABAAAAAQAAAAChjbGFwAAAAIAAAAAEAAAAQAAAAAf///+AAAAAC////0AAAAAIAAAAQcGl4aQAAAAADCAgIAAAACWlyb3QDAAAAGWlwbWEAAAAAAAAAAQABBoECAwWEhgAAABppcmVmAAAAAAAAAA5jZHNjAAIAAQABAAAA5G1kYXQAAAAuKAGvEyFiY0D1JyL//0Nqf+o8J/2F2WFncrrBW/L6wPZkm8DzqpGegIdppzAVeAAAAAZFeGlmAABNTQAqAAAACAADAQ8AAgAAAAgAAAAyARIAAwAAAAEABgAAiCUABAAAAAEAAAA6AAAAAFRlc3RDYW0AAAQAAQACAAAAAk4AAAAAAgAFAAAAAwAAAHAAAwACAAAAAkUAAAAABAAFAAAAAwAAAIgAAAAAAAAALwAAAAEAAAAeAAAAAQAAAAAAAAABAAAAEwAAAAEAAAACAAAAAQAAAAAAAAAB",
};
const fixture = (name: string) => Uint8Array.from(atob(FIXTURES[name]), (c) => c.charCodeAt(0));
const text = (bytes: Uint8Array) => String.fromCharCode(...bytes);

/** Orientation value (tag 0x0112) of an EXIF payload written by Pillow (little-endian). */
function orientation(payload: Uint8Array): number | undefined {
  const view = new DataView(payload.buffer, payload.byteOffset + 6);
  const little = payload[6] === 0x49;
  const ifd = view.getUint32(4, little);
  for (let n = 0; n < view.getUint16(ifd, little); n++) {
    const entry = ifd + 2 + n * 12;
    if (view.getUint16(entry, little) === 0x0112) return view.getUint16(entry + 8, little);
  }
  return undefined;
}

describe("EXIF", () => {
  it("reads the EXIF segment of a JPEG", () => {
    const exif = jpegExif(fixture("exif.jpg"))!;
    expect(text(exif.subarray(0, 6))).toBe("Exif\0\0");
    expect(text(exif)).toContain("TestCam");
    expect(orientation(exif)).toBe(6);
  });

  it("reads the Exif item of a HEIC file", () => {
    const exif = heifExif(fixture("exif.heic"))!;
    expect(exif).not.toBeNull();
    expect(text(exif.subarray(0, 6))).toBe("Exif\0\0");
    expect(text(exif)).toContain("TestCam");
    expect(orientation(exif)).toBe(6);
  });

  it("finds nothing in files without metadata", () => {
    expect(jpegExif(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]))).toBeNull();
    expect(heifExif(new Uint8Array(40))).toBeNull();
  });

  it("puts upright EXIF into a re-encoded JPEG", () => {
    const exif = jpegExif(fixture("exif.jpg"))!;
    const upright = uprightExif(exif);
    expect(orientation(upright)).toBe(1);
    expect(orientation(exif)).toBe(6); // the original is not changed

    const jfif = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0x4a, 0x46, 0xff, 0xda, 1, 2, 0xff, 0xd9]);
    const merged = withExif(jfif, upright);
    expect([...merged.subarray(0, 4)]).toEqual([0xff, 0xd8, 0xff, 0xe1]);
    expect(jpegExif(merged)).toEqual(upright);
    expect([...merged.subarray(-6)]).toEqual([0xff, 0xda, 1, 2, 0xff, 0xd9]); // image data kept
  });
});
