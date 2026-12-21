// Photo metadata (EXIF): read it from JPEG and HEIC files and put it into a
// re-encoded JPEG. Re-encoding through a canvas always drops it, so this is
// only needed when the user chose to keep it.

const EXIF_HEADER = [0x45, 0x78, 0x69, 0x66, 0, 0]; // "Exif\0\0"
const ORIENTATION_TAG = 0x0112;

function startsWith(bytes: Uint8Array, offset: number, prefix: number[]): boolean {
  return prefix.every((value, i) => bytes[offset + i] === value);
}

function fourCC(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(...bytes.subarray(offset, offset + 4));
}

/** Return the EXIF payload ("Exif\0\0" + TIFF data) of a JPEG file, if any. */
export function jpegExif(bytes: Uint8Array): Uint8Array | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 4 <= bytes.length && bytes[i] === 0xff) {
    const marker = bytes[i + 1];
    if (marker === 0xda || marker === 0xd9) break; // image data starts
    const length = (bytes[i + 2] << 8) | bytes[i + 3];
    if (marker === 0xe1 && startsWith(bytes, i + 4, EXIF_HEADER)) return bytes.slice(i + 4, i + 2 + length);
    i += 2 + length;
  }
  return null;
}

interface Box {
  type: string;
  start: number; // first byte of the content
  end: number;
}

function* boxes(bytes: Uint8Array, start: number, end: number): Generator<Box> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let i = start;
  while (i + 8 <= end) {
    let size = view.getUint32(i);
    let header = 8;
    if (size === 1) {
      size = Number(view.getBigUint64(i + 8));
      header = 16;
    } else if (size === 0) {
      size = end - i;
    }
    if (size < header || i + size > end) return;
    yield { type: fourCC(bytes, i + 4), start: i + header, end: i + size };
    i += size;
  }
}

function readUint(view: DataView, offset: number, size: number): number {
  if (size === 0) return 0;
  if (size === 2) return view.getUint16(offset);
  if (size === 4) return view.getUint32(offset);
  if (size === 8) return Number(view.getBigUint64(offset));
  throw new Error("size");
}

/** Return the EXIF payload of a HEIC/HEIF file (its "Exif" item), if any. */
export function heifExif(bytes: Uint8Array): Uint8Array | null {
  try {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const meta = [...boxes(bytes, 0, bytes.length)].find((b) => b.type === "meta");
    if (!meta) return null;
    const children = [...boxes(bytes, meta.start + 4, meta.end)]; // meta is a full box
    const iinf = children.find((b) => b.type === "iinf");
    const iloc = children.find((b) => b.type === "iloc");
    if (!iinf || !iloc) return null;

    // Find the id of the item of type "Exif".
    let exifId: number | null = null;
    const iinfVersion = bytes[iinf.start];
    const entriesStart = iinf.start + 4 + (iinfVersion === 0 ? 2 : 4);
    for (const infe of boxes(bytes, entriesStart, iinf.end)) {
      if (infe.type !== "infe") continue;
      const version = bytes[infe.start];
      if (version < 2) continue;
      const idSize = version === 2 ? 2 : 4;
      const id = readUint(view, infe.start + 4, idSize);
      if (fourCC(bytes, infe.start + 4 + idSize + 2) === "Exif") {
        exifId = id;
        break;
      }
    }
    if (exifId === null) return null;

    // Find where that item's bytes are.
    const version = bytes[iloc.start];
    let i = iloc.start + 4;
    const offsetSize = bytes[i] >> 4;
    const lengthSize = bytes[i] & 0x0f;
    const baseOffsetSize = bytes[i + 1] >> 4;
    const indexSize = version === 1 || version === 2 ? bytes[i + 1] & 0x0f : 0;
    i += 2;
    const idSize = version < 2 ? 2 : 4;
    const count = readUint(view, i, idSize);
    i += idSize;
    for (let n = 0; n < count; n++) {
      const id = readUint(view, i, idSize);
      i += idSize;
      let method = 0;
      if (version === 1 || version === 2) {
        method = view.getUint16(i) & 0x0f;
        i += 2;
      }
      i += 2; // data_reference_index
      const base = readUint(view, i, baseOffsetSize);
      i += baseOffsetSize;
      const extents = view.getUint16(i);
      i += 2;
      const parts: Uint8Array[] = [];
      for (let e = 0; e < extents; e++) {
        i += indexSize;
        const offset = readUint(view, i, offsetSize);
        i += offsetSize;
        const length = readUint(view, i, lengthSize);
        i += lengthSize;
        parts.push(bytes.subarray(base + offset, base + offset + length));
      }
      if (id !== exifId) continue;
      if (method !== 0) return null; // data inside the meta box: not used by cameras
      const data = concat(parts);
      // The item starts with the offset of the TIFF header ("II*\0" / "MM\0*").
      const tiff = data.subarray(4 + new DataView(data.buffer, data.byteOffset).getUint32(0));
      if (tiff.length < 8) return null;
      return concat([new Uint8Array(EXIF_HEADER), tiff]);
    }
  } catch {
    // Damaged or unusual file: no metadata.
  }
  return null;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/**
 * Return a copy of an EXIF payload with the orientation set to "normal".
 * The re-encoded picture is already turned upright, so the original value
 * would turn it a second time.
 */
export function uprightExif(payload: Uint8Array): Uint8Array {
  const out = payload.slice();
  try {
    const tiff = 6;
    const view = new DataView(out.buffer, out.byteOffset + tiff);
    const little = out[tiff] === 0x49; // "II"
    const ifd = view.getUint32(4, little);
    const entries = view.getUint16(ifd, little);
    for (let n = 0; n < entries; n++) {
      const entry = ifd + 2 + n * 12;
      if (view.getUint16(entry, little) === ORIENTATION_TAG) view.setUint16(entry + 8, 1, little);
    }
  } catch {
    // Leave it as it is.
  }
  return out;
}

/** Insert an EXIF payload into a JPEG (right after its start marker). */
export function withExif(jpeg: Uint8Array, payload: Uint8Array): Uint8Array {
  if (payload.length + 2 > 0xffff) return jpeg; // too large for one segment
  const length = payload.length + 2;
  const segment = concat([new Uint8Array([0xff, 0xe1, length >> 8, length & 0xff]), payload]);
  // Drop the JFIF header: EXIF files start with the EXIF segment.
  let rest = 2;
  if (jpeg[2] === 0xff && jpeg[3] === 0xe0) rest = 4 + ((jpeg[4] << 8) | jpeg[5]);
  return concat([jpeg.subarray(0, 2), segment, jpeg.subarray(rest)]);
}

/** Read the EXIF payload of a JPEG or HEIC photo. */
export async function readExif(file: Blob, heif: boolean): Promise<Uint8Array | null> {
  // JPEG metadata is at the start; HEIC keeps it anywhere, so read it all.
  const bytes = new Uint8Array(await (heif ? file : file.slice(0, 256 * 1024)).arrayBuffer());
  return heif ? heifExif(bytes) : jpegExif(bytes);
}
