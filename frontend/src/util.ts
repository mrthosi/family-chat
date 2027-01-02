// Pure helpers: formatting, link detection and client-side media processing.

import { loadChunk } from "./chunk";
import { readExif, uprightExif, withExif } from "./exif";
import { isAnimated, stripMetadata } from "./sticker";
import type { HomeAssistant } from "./types";

const URL_RE = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi;

export type TextPart = { text: string; href?: string };

/** Split text into plain parts and http(s) links. Rendering stays escaped. */
export function linkify(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(URL_RE)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: match[0], href: match[0] });
    last = start + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** True if the text is only one to three emoji (shown larger, without a bubble). */
export function isEmojiOnly(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 24) return false;
  const emoji = /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u;
  return emoji.test(trimmed);
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}

const AVATAR_COLORS = ["#e57373", "#f06292", "#ba68c8", "#7986cb", "#4fc3f7", "#4db6ac", "#81c784", "#ffb74d", "#a1887f"];

export function avatarColor(id: string): string {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function sameDay(a: number, b: number): boolean {
  const x = new Date(a * 1000);
  const y = new Date(b * 1000);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

export function formatTime(ts: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(new Date(ts * 1000));
}

/** Short label for the conversation list: time today, weekday this week, else date. */
export function formatListTime(ts: number, locale: string, now = Date.now()): string {
  const date = new Date(ts * 1000);
  const ageDays = (now - date.getTime()) / 86400000;
  if (sameDay(ts, now / 1000)) return formatTime(ts, locale);
  if (ageDays < 6) return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(date);
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(date);
}

export function formatDay(ts: number, locale: string, today: string, yesterday: string, now = Date.now()): string {
  if (sameDay(ts, now / 1000)) return today;
  if (sameDay(ts, now / 1000 - 86400)) return yesterday;
  return new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric" }).format(new Date(ts * 1000));
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDuration(seconds: number | null): string {
  if (!seconds) return "";
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Read the plain text of a contenteditable field. Browsers write line breaks
 * as "\n", <br> or a <div> per line; innerText doubles empty <div><br></div>
 * lines. The last break of a line only gives an empty line its height.
 */
export function editableText(root: Node): string {
  const lines: string[] = [];
  let run = "";
  const flush = () => {
    if (run) lines.push(run.replace(/\n$/, ""));
    run = "";
  };
  for (const node of root.childNodes) {
    if (node.nodeName === "#text") run += (node as Text).data;
    else if (node.nodeName === "BR") run += "\n";
    else if (node.nodeName === "DIV" || node.nodeName === "P") {
      flush();
      if (node.childNodes.length) lines.push(editableText(node));
    } else run += editableText(node);
  }
  flush();
  return lines.join("\n").replace(/\u00a0/g, " ");
}

/**
 * Copy text to the clipboard. The async Clipboard API needs a secure context
 * and is missing in some app web views, so fall back to a hidden textarea.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  area.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

// --- media processing -------------------------------------------------------

const MAX_IMAGE_EDGE = 2048;
const THUMB_EDGE = 480;

export interface PreparedFile {
  file: Blob;
  filename: string;
  width?: number;
  height?: number;
  duration?: number;
  thumbnail?: Blob;
  previewUrl?: string;
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode"))), "image/jpeg", quality),
  );
}

function drawScaled(source: CanvasImageSource, width: number, height: number, maxEdge: number): HTMLCanvasElement {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function renamed(filename: string, ext: string): string {
  const dot = filename.lastIndexOf(".");
  return (dot > 0 ? filename.slice(0, dot) : filename || "photo") + ext;
}

// Image types every browser can show; others (e.g. HEIC) are listed as files.
const VIEWABLE_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

/** Whether an attachment is shown as a picture or video rather than a file. */
export function isVisualMedia(mime: string): boolean {
  return VIEWABLE_IMAGE_TYPES.has(mime) || mime.startsWith("video/");
}

const HEIF_TYPES = new Set(["image/heic", "image/heif", "image/heic-sequence", "image/heif-sequence"]);
const HEIF_BRANDS = new Set(["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"]);

/** Whether a file is a HEIC/HEIF photo, by type, name or file header. */
export async function isHeif(file: Blob & { name?: string }): Promise<boolean> {
  if (HEIF_TYPES.has(file.type.toLowerCase())) return true;
  if (/\.(heic|heif|hif)$/i.test(file.name ?? "")) return true;
  if (file.type && file.type !== "application/octet-stream") return false;
  return isHeifHeader(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
}

/** Whether the first bytes are an ISO-BMFF "ftyp" box with a HEIF brand. */
export function isHeifHeader(head: Uint8Array): boolean {
  if (head.length < 12) return false;
  const text = String.fromCharCode(...head.slice(4, 12));
  return text.startsWith("ftyp") && HEIF_BRANDS.has(text.slice(4));
}

/** Decode a photo, also HEIC, which most browsers (Chrome, Edge) cannot. */
async function decodeImage(file: File): Promise<ImageBitmap> {
  const options = { imageOrientation: "from-image" } as ImageBitmapOptions;
  try {
    return await createImageBitmap(file, options);
  } catch (err) {
    if (!(await isHeif(file))) throw err;
    // libheif in WebAssembly, about 1 MB compressed: loaded only when needed.
    const { heicTo } = await loadChunk(() => import("heic-to"));
    return heicTo({ blob: file, type: "bitmap", options });
  }
}

// Larger pictures are photos or screenshots, not stickers.
const MAX_STICKER_EDGE = 1024;

function hasTransparency(canvas: HTMLCanvasElement): boolean {
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

/**
 * Keep GIFs and stickers as they are, so they stay animated or transparent.
 * They get no JPEG thumbnail: the chat shows the original. Returns null for
 * any other picture.
 */
async function prepareSticker(file: File): Promise<PreparedFile | null> {
  if (!["image/gif", "image/png", "image/webp"].includes(file.type)) return null;
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const canvas = drawScaled(bitmap, width, height, THUMB_EDGE);
  bitmap.close();
  let content: Blob = file;
  if (file.type !== "image/gif") {
    if (Math.max(width, height) > MAX_STICKER_EDGE) return null;
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isAnimated(bytes) && !hasTransparency(canvas)) return null;
    content = new Blob([stripMetadata(bytes) as BlobPart], { type: file.type });
  }
  return {
    file: content,
    filename: file.name || `image.${file.type.slice(6)}`,
    width,
    height,
    previewUrl: URL.createObjectURL(content),
  };
}

/**
 * Downscale photos to keep uploads fast; make a poster frame for videos.
 * Photo metadata (EXIF: camera, time, GPS) is removed unless `keepExif`.
 * With `stickers`, GIFs and stickers are recognised and sent unchanged.
 */
export async function prepareFile(file: File, { keepExif = false, stickers = false } = {}): Promise<PreparedFile> {
  if (stickers) {
    const sticker = await prepareSticker(file).catch(() => null);
    if (sticker) return sticker;
  }
  const heif = await isHeif(file);
  if ((file.type.startsWith("image/") && file.type !== "image/gif") || heif) {
    try {
      const bitmap = await decodeImage(file);
      const full = drawScaled(bitmap, bitmap.width, bitmap.height, MAX_IMAGE_EDGE);
      const thumb = drawScaled(bitmap, bitmap.width, bitmap.height, THUMB_EDGE);
      bitmap.close();
      let encoded = await canvasToJpeg(full, 0.85);
      // Keep the original if re-encoding would not make it smaller; it still
      // has its metadata, so only when that is wanted.
      const useOriginal = keepExif && encoded.size >= file.size && file.type === "image/jpeg";
      if (keepExif && !useOriginal) {
        const exif = await readExif(file, heif).catch(() => null);
        if (exif) {
          const bytes = withExif(new Uint8Array(await encoded.arrayBuffer()), uprightExif(exif));
          encoded = new Blob([bytes as BlobPart], { type: "image/jpeg" });
        }
      }
      return {
        file: useOriginal ? file : encoded,
        filename: useOriginal ? file.name : renamed(file.name, ".jpg"),
        width: full.width,
        height: full.height,
        thumbnail: await canvasToJpeg(thumb, 0.75),
        previewUrl: URL.createObjectURL(encoded),
      };
    } catch {
      // The browser cannot decode it: send as a file.
      return { file, filename: file.name };
    }
  }
  if (file.type.startsWith("video/")) {
    try {
      return { file, filename: file.name, ...(await videoPoster(file)) };
    } catch {
      return { file, filename: file.name };
    }
  }
  return { file, filename: file.name };
}

function videoPoster(file: File): Promise<Omit<PreparedFile, "file" | "filename">> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    const fail = () => {
      URL.revokeObjectURL(url);
      reject(new Error("video"));
    };
    const timer = window.setTimeout(fail, 8000);
    video.onerror = () => {
      window.clearTimeout(timer);
      fail();
    };
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
    };
    video.onseeked = async () => {
      window.clearTimeout(timer);
      try {
        const canvas = drawScaled(video, video.videoWidth, video.videoHeight, THUMB_EDGE);
        const thumbnail = await canvasToJpeg(canvas, 0.75);
        resolve({
          width: video.videoWidth,
          height: video.videoHeight,
          duration: Number.isFinite(video.duration) ? video.duration : undefined,
          thumbnail,
          previewUrl: URL.createObjectURL(thumbnail),
        });
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    video.src = url;
  });
}

export type Delivery = "normal" | "silent" | "urgent";

const DELIVERY_COMMANDS: Record<string, Delivery> = {
  silent: "silent",
  csendes: "silent",
  halk: "silent",
  urgent: "urgent",
  sos: "urgent",
  surgos: "urgent",
  "sürgős": "urgent",
};

/** Read a leading /silent or /sos style command and strip it from the text. */
export function parseDelivery(text: string): { delivery: Delivery; text: string } {
  const match = /^\/(\p{L}+)(?:\s+|$)/u.exec(text.trimStart());
  const delivery = match ? DELIVERY_COMMANDS[match[1].toLowerCase()] : undefined;
  if (!match || !delivery) return { delivery: "normal", text };
  return { delivery, text: text.trimStart().slice(match[0].length) };
}

export type SnippetPart = { text: string; hit: boolean };

/** Split a search snippet into plain text and matched words. */
export function splitSnippet(snippet: string): SnippetPart[] {
  const parts: SnippetPart[] = [];
  for (const [index, chunk] of snippet.split(/[\u0002\u0003]/).entries()) {
    if (chunk) parts.push({ text: chunk, hit: index % 2 === 1 });
  }
  return parts;
}

/** Whether a new hass object differs in anything the panel uses. */
export function hassChanged(value?: HomeAssistant, old?: HomeAssistant): boolean {
  if (!value || !old) return value !== old;
  return (
    value.connection !== old.connection ||
    value.connected !== old.connected ||
    value.language !== old.language ||
    value.locale?.language !== old.locale?.language ||
    value.themes?.darkMode !== old.themes?.darkMode
  );
}

const LIST_COMMANDS = new Set(["lista", "list", "bevásárlás", "bevasarlas"]);

/**
 * Read a "/lista milk, bread" command (English: /list). Returns the text
 * after the command (maybe empty), or null when the message is no list command.
 */
export function parseListCommand(text: string): string | null {
  const match = /^\/(\p{L}+)(?:\s+|$)/u.exec(text.trimStart());
  if (!match || !LIST_COMMANDS.has(match[1].toLowerCase())) return null;
  return text.trimStart().slice(match[0].length).trim();
}

const POLL_COMMAND = /^\/(szavazás|szavazas|poll)(?:\s+|$)/i;

/** Read a "/szavazás title" command (English: /poll): the title (maybe empty), or null for other text. */
export function parsePollCommand(text: string): string | null {
  const trimmed = text.trim().normalize("NFC");
  const match = POLL_COMMAND.exec(trimmed);
  return match ? trimmed.slice(match[0].length) : null;
}

const FIREWORKS_COMMAND = /^\/(tűzijáték|tuzijatek|fireworks)$/i;

/** Whether the text is the hidden command that plays the fireworks just for me. */
export function isFireworksCommand(text: string): boolean {
  return FIREWORKS_COMMAND.test(text.trim().normalize("NFC"));
}

/** Whether a route id names a to-do list entity instead of a conversation. */
export function isListId(id: string | null | undefined): boolean {
  return !!id && id.startsWith("todo.");
}

/** Compare form of a list item: no case, accents or extra spaces (as the server does). */
export function normalizeItem(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

/**
 * Items that match what is being typed: those starting with it first, then
 * those containing it (whole words of it, accents ignored).
 */
export function matchItems<T extends { summary: string }>(items: T[], typed: string, limit = 6): T[] {
  const query = normalizeItem(typed);
  if (query.length < 2) return [];
  const starts: T[] = [];
  const contains: T[] = [];
  for (const item of items) {
    const key = normalizeItem(item.summary);
    if (key.startsWith(query) || key.split(" ").some((word) => word.startsWith(query))) starts.push(item);
    else if (key.includes(query)) contains.push(item);
  }
  return [...starts, ...contains].slice(0, limit);
}

/** Symbol of a shared list: a cart for shopping lists, a clipboard otherwise. */
export function listIcon(list: { entity_id: string; name: string }): string {
  return /shop|bevás|bevas|grocer|einkauf/i.test(`${list.entity_id} ${list.name}`) ? "🛒" : "📋";
}
