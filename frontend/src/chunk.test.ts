import { afterEach, describe, expect, it, vi } from "vitest";
import { isChunkError, loadChunk } from "./chunk";

describe("isChunkError", () => {
  it("recognises failed chunk fetches in every browser", () => {
    expect(isChunkError(new TypeError("Failed to fetch dynamically imported module: http://x/chunks/board-1.js"))).toBe(true);
    expect(isChunkError(new TypeError("Importing a module script failed."))).toBe(true);
    expect(isChunkError(new TypeError("error loading dynamically imported module: http://x/a.js"))).toBe(true);
    expect(isChunkError(new Error("Unknown game"))).toBe(false);
  });
});

describe("loadChunk", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns the module", async () => {
    await expect(loadChunk(async () => 42)).resolves.toBe(42);
  });

  it("reloads once when the file is gone, then gives up", async () => {
    const store = new Map<string, string>();
    const reload = vi.fn();
    vi.stubGlobal("sessionStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });
    vi.stubGlobal("window", { location: { reload } });
    const gone = () => Promise.reject(new TypeError("Failed to fetch dynamically imported module: x"));
    void loadChunk(gone);
    await Promise.resolve();
    await Promise.resolve();
    expect(reload).toHaveBeenCalledTimes(1);
    await expect(loadChunk(gone)).rejects.toThrow("dynamically imported");
    expect(reload).toHaveBeenCalledTimes(1);
    await expect(loadChunk(() => Promise.reject(new Error("other")))).rejects.toThrow("other");
  });
});
