export const LONG_PRESS_MS = 450;
/** A timer later than this means the page was busy; the release may still be queued. */
const LATE_MS = 100;
/** Time given to a queued release to arrive before the press counts as held. */
const RECHECK_MS = 100;
/** A timer later than this means the page was frozen, so the press is stale. */
const STALE_MS = 1000;

interface Press {
  open: () => void;
  target: Element | null;
  touch: boolean;
  /** The browser recognised the long press too, so a cancel no longer means "released". */
  confirmed: boolean;
  timer?: number;
}

/**
 * Opens a menu when a press is really held.
 *
 * On Android the release of a touch can get lost or arrive late: when the app
 * goes to the background mid-touch, when the page is busy reconnecting, or when
 * the pressed row is re-rendered away. A plain timer then opens the menu by
 * itself, and so can the browser's own contextmenu event. Touch menus therefore
 * open only from here, and only while the press is known to be live.
 */
export class LongPress {
  private _press: Press | null = null;

  start(ev: PointerEvent, open: () => void): void {
    this.cancel();
    const press: Press = {
      open,
      target: ev.currentTarget as Element | null,
      touch: ev.pointerType === "touch",
      confirmed: false,
    };
    this._press = press;
    window.addEventListener("pointerup", this.cancel, true);
    window.addEventListener("pointercancel", this.release, true);
    window.addEventListener("blur", this.cancel);
    document.addEventListener("visibilitychange", this.cancel);
    this._wait(press, LONG_PRESS_MS);
  }

  /** Forget the press, whatever its state. */
  cancel = (): void => {
    if (!this._press) return;
    window.clearTimeout(this._press.timer);
    this._press = null;
    window.removeEventListener("pointerup", this.cancel, true);
    window.removeEventListener("pointercancel", this.release, true);
    window.removeEventListener("blur", this.cancel);
    document.removeEventListener("visibilitychange", this.cancel);
  };

  /** The pointer left or was cancelled, e.g. because a scroll started. */
  release = (): void => {
    if (!this._press?.confirmed) this.cancel();
  };

  /** Right click and keyboard open at once; for touch the timer decides. */
  contextMenu(ev: Event, open: () => void): void {
    ev.preventDefault();
    if ((ev as PointerEvent).pointerType === "touch") {
      if (this._press) this._press.confirmed = true;
      return;
    }
    this.cancel();
    open();
  }

  /** Holding a picture or link must not turn into a native drag, which ends the touch. */
  dragStart = (ev: Event): void => {
    if (this._press?.touch) ev.preventDefault();
  };

  private _wait(press: Press, delay: number): void {
    const due = performance.now() + delay;
    press.timer = window.setTimeout(() => {
      const late = performance.now() - due;
      if (late > LATE_MS && late <= STALE_MS) {
        this._wait(press, RECHECK_MS);
        return;
      }
      this.cancel();
      if (late > STALE_MS || document.visibilityState !== "visible" || !press.target?.isConnected) return;
      press.open();
    }, delay);
  }
}
