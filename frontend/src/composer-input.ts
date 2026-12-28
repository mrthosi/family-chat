import { LitElement, html, type TemplateResult } from "lit";
import { editableText } from "./util";

const MAX_HEIGHT = 140;

/** Formatting shortcuts have no meaning in a plain text message. */
const BLOCKED_INPUT = /^(format|insert(OrderedList|UnorderedList|HorizontalRule|Link)$)/;

/**
 * Android keyboards offer GIFs and stickers only to rich editable fields (in
 * Chromium: behind the "AndroidMediaInsertion" feature), never to a textarea.
 * Other platforms keep the textarea.
 */
export function wantsRichInput(userAgent = navigator.userAgent): boolean {
  return /\bAndroid\b/.test(userAgent);
}

/**
 * Message field of the composer: a plain text editor that also accepts files.
 *
 * Events: `input` when the text changed, `paste-files` (detail: File[]) when
 * pictures or files are pasted or inserted by the keyboard. It renders into
 * the light DOM, so the panel's styles apply.
 */
export class FamilyChatComposerInput extends LitElement {
  static properties = {
    value: { attribute: false },
    placeholder: { type: String },
    textOnly: { type: Boolean },
  };

  placeholder = "";
  /** Ignore files, e.g. while a sent message is edited. */
  textOnly = false;

  private _value = "";
  private readonly _rich = wantsRichInput();

  protected createRenderRoot(): HTMLElement {
    return this;
  }

  get value(): string {
    return this._value;
  }

  set value(value: string) {
    if (value === this._value) return;
    this._value = value;
    if (this._field) this._writeField();
  }

  private get _field(): HTMLElement | null {
    return this.querySelector<HTMLElement>(".field");
  }

  /** Focus the field with the caret after the text. */
  focus(): void {
    const field = this._field;
    if (!field) return;
    field.focus();
    if (this._rich) this._caretToEnd(field);
  }

  protected firstUpdated(): void {
    this._writeField();
  }

  protected render(): TemplateResult {
    if (!this._rich) {
      return html`<textarea
        class="field"
        rows="1"
        placeholder=${this.placeholder}
        @input=${this._onInput}
        @paste=${this._onPaste}
      ></textarea>`;
    }
    // Must be contenteditable="true": keyboards do not offer pictures to
    // "plaintext-only". Its content is managed here, not by the template.
    return html`<div
      class="field"
      contenteditable="true"
      role="textbox"
      aria-multiline="true"
      aria-label=${this.placeholder}
      data-placeholder=${this.placeholder}
      autocapitalize="sentences"
      spellcheck="true"
      @beforeinput=${this._onBeforeInput}
      @input=${this._onInput}
      @paste=${this._onPaste}
      @keydown=${this._onKeyDown}
    ></div>`;
  }

  private _readField(field: HTMLElement): string {
    if (field instanceof HTMLTextAreaElement) return field.value;
    return editableText(field);
  }

  private _writeField(): void {
    const field = this._field!;
    if (field instanceof HTMLTextAreaElement) {
      field.value = this._value;
      this._fitHeight(field);
      return;
    }
    field.textContent = this._value.endsWith("\n") ? `${this._value}\n` : this._value;
    field.classList.toggle("empty", !this._value);
  }

  private _fitHeight(area: HTMLTextAreaElement): void {
    area.style.height = "";
    if (!area.value) return;
    area.style.height = "auto";
    area.style.height = `${Math.min(area.scrollHeight, MAX_HEIGHT)}px`;
  }

  private _caretToEnd(field: HTMLElement): void {
    const selection = window.getSelection();
    selection?.selectAllChildren(field);
    selection?.collapseToEnd();
  }

  private _onInput(ev: Event): void {
    const field = ev.currentTarget as HTMLElement;
    this._value = this._readField(field);
    if (field instanceof HTMLTextAreaElement) {
      this._fitHeight(field);
      return;
    }
    field.classList.toggle("empty", !this._value);
    // Dropped content can bring markup along: reduce it to its text.
    if (!(ev as InputEvent).isComposing && field.querySelector(":not(br, div)")) {
      this._writeField();
      this._caretToEnd(field);
    }
  }

  private _onBeforeInput(ev: InputEvent): void {
    if (BLOCKED_INPUT.test(ev.inputType)) {
      ev.preventDefault();
    } else if (ev.inputType === "insertParagraph" && ev.cancelable) {
      ev.preventDefault();
      document.execCommand("insertLineBreak");
    }
  }

  private _onKeyDown(ev: KeyboardEvent): void {
    // Home Assistant's one-letter shortcuts skip text areas only.
    if (ev.key.length === 1) ev.stopPropagation();
  }

  private _onPaste(ev: ClipboardEvent): void {
    const files = [...(ev.clipboardData?.files ?? [])];
    if (files.length && !this.textOnly) {
      ev.preventDefault();
      this.dispatchEvent(new CustomEvent<File[]>("paste-files", { detail: files }));
      return;
    }
    if (!this._rich) return;
    // Never let markup or pictures into the message field itself.
    ev.preventDefault();
    const text = ev.clipboardData?.getData("text/plain").replace(/\r\n?/g, "\n");
    if (text) document.execCommand("insertText", false, text);
  }
}

if (!customElements.get("family-chat-composer-input")) {
  customElements.define("family-chat-composer-input", FamilyChatComposerInput);
}
