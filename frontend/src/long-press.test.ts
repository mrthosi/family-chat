import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LONG_PRESS_MS, LongPress } from "./long-press";

let page: EventTarget & { visibilityState: string };
let target: { isConnected: boolean };
let open: ReturnType<typeof vi.fn<() => void>>;
let press: LongPress;

const down = (pointerType = "touch") =>
  press.start({ pointerType, currentTarget: target } as unknown as PointerEvent, open);
const menu = (pointerType: string) => {
  const preventDefault = vi.fn();
  press.contextMenu({ pointerType, preventDefault } as unknown as Event, open);
  expect(preventDefault).toHaveBeenCalled();
};

beforeEach(() => {
  vi.useFakeTimers();
  const win = Object.assign(new EventTarget(), {
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
    clearTimeout: (id: number) => clearTimeout(id),
  });
  page = Object.assign(new EventTarget(), { visibilityState: "visible" });
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", page);
  target = { isConnected: true };
  open = vi.fn<() => void>();
  press = new LongPress();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("LongPress", () => {
  it("opens once when the press is held", () => {
    down();
    menu("touch");
    vi.advanceTimersByTime(LONG_PRESS_MS - 1);
    expect(open).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2000);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it.each(["pointerup", "pointercancel", "blur"])("does not open after %s", (type) => {
    down();
    window.dispatchEvent(new Event(type));
    vi.advanceTimersByTime(2000);
    expect(open).not.toHaveBeenCalled();
  });

  it("does not open when the app was left mid-touch and the release got lost", () => {
    down();
    page.visibilityState = "hidden";
    page.dispatchEvent(new Event("visibilitychange"));
    page.visibilityState = "visible";
    page.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(2000);
    expect(open).not.toHaveBeenCalled();
  });

  it("does not open when the pressed row is gone", () => {
    down();
    target.isConnected = false;
    vi.advanceTimersByTime(2000);
    expect(open).not.toHaveBeenCalled();
  });

  it("waits for a queued release when the page was busy", () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    down();
    now.mockReturnValue(LONG_PRESS_MS + 400);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(open).not.toHaveBeenCalled();
    window.dispatchEvent(new Event("pointerup"));
    vi.advanceTimersByTime(2000);
    expect(open).not.toHaveBeenCalled();
  });

  it("still opens after a busy page when the finger stays down", () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    down();
    now.mockReturnValue(LONG_PRESS_MS + 400);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    now.mockReturnValue(LONG_PRESS_MS + 500);
    vi.advanceTimersByTime(100);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("drops the press when the page was frozen", () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    down();
    now.mockReturnValue(60_000);
    vi.advanceTimersByTime(2000);
    expect(open).not.toHaveBeenCalled();
  });

  it("ignores a touch contextmenu without a live press", () => {
    menu("touch");
    vi.advanceTimersByTime(2000);
    expect(open).not.toHaveBeenCalled();
  });

  it("opens at once on right click", () => {
    down("mouse");
    menu("mouse");
    vi.advanceTimersByTime(2000);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("survives a browser cancel after the long press was recognised", () => {
    down();
    menu("touch");
    window.dispatchEvent(new Event("pointercancel"));
    vi.advanceTimersByTime(LONG_PRESS_MS);
    expect(open).toHaveBeenCalledTimes(1);
  });
});
