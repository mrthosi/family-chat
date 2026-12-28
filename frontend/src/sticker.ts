/**
 * Stickers: small PNG or WebP pictures with a transparent background or
 * animation. Converting them to JPEG like photos would lose both.
 */

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_METADATA = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);
const WEBP_METADATA = new Set(["EXIF", "XMP "]);
const VP8X_ANIMATION = 0x02;
const VP8X_METADATA = 0x08 | 0x04; // EXIF and XMP

interface Chunk {
  type: string;
  start: number;
  end: number;
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

function isPng(bytes: Uint8Array): boolean {
  return PNG_SIGNATURE.every((value, i) => bytes[i] === value);
}

function isWebp(bytes: Uint8Array): boolean {
  return ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP";
}

/** List the chunks of a PNG or WebP file; stops at the first damaged one. */
function chunks(bytes: Uint8Array): Chunk[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const png = isPng(bytes);
  const list: Chunk[] = [];
  let start = png ? 8 : 12;
  while (start + 8 <= bytes.length) {
    const size = view.getUint32(png ? start : start + 4, !png);
    // PNG: length, type, data, CRC. RIFF: type, length, data padded to even.
    const end = png ? start + 12 + size : start + 8 + size + (size & 1);
    if (end > bytes.length) break;
    list.push({ type: ascii(bytes, png ? start + 4 : start, 4), start, end });
    start = end;
  }
  return list;
}

/** Whether a PNG or WebP picture is animated. */
export function isAnimated(bytes: Uint8Array): boolean {
  if (isPng(bytes)) return chunks(bytes).some((chunk) => chunk.type === "acTL");
  if (isWebp(bytes)) return ascii(bytes, 12, 4) === "VP8X" && (bytes[20] & VP8X_ANIMATION) !== 0;
  return false;
}

/** Remove metadata (EXIF, XMP, text) from a PNG or WebP without re-encoding. */
export function stripMetadata(bytes: Uint8Array): Uint8Array {
  const png = isPng(bytes);
  if (!png && !isWebp(bytes)) return bytes;
  const drop = png ? PNG_METADATA : WEBP_METADATA;
  const all = chunks(bytes);
  const keep = all.filter((chunk) => !drop.has(chunk.type));
  if (keep.length === all.length) return bytes;
  const head = png ? 8 : 12;
  const result = new Uint8Array(head + keep.reduce((sum, chunk) => sum + chunk.end - chunk.start, 0));
  result.set(bytes.subarray(0, head));
  let offset = head;
  for (const chunk of keep) {
    result.set(bytes.subarray(chunk.start, chunk.end), offset);
    if (chunk.type === "VP8X") result[offset + 8] &= ~VP8X_METADATA;
    offset += chunk.end - chunk.start;
  }
  if (!png) new DataView(result.buffer).setUint32(4, result.length - 8, true);
  return result;
}
