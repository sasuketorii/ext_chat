/**
 * injector.ts - Content Script for text injection and form submission.
 *
 * Injected into target tabs by the service worker via chrome.scripting.executeScript.
 * Listens for INJECT_AND_SEND messages, sets the input value using React-compatible
 * native setter approach, and triggers form submission.
 */

import type { InputConfig, SubmitConfig, InputKind } from '../types/profile';
import type { InjectAndSendResponse } from '../types/message';
import { Actions } from '../shared/constants';

// ---------------------------------------------------------------------------
// Duplicate injection guard (PLAN.md Section 7.2)
// ---------------------------------------------------------------------------

if (!(window as any).__mtcb_injector_loaded) {
  (window as any).__mtcb_injector_loaded = true;
  chrome.runtime.onMessage.addListener(handleMessage);
}

// ---------------------------------------------------------------------------
// Message handler
// ---------------------------------------------------------------------------

function handleMessage(
  message: any,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: InjectAndSendResponse) => void,
): boolean | void {
  if (message.action === Actions.INJECT_AND_SEND) {
    injectAndSend(message.payload)
      .then((result) => sendResponse(result))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true; // keep sendResponse channel open for async
  }
}

// ---------------------------------------------------------------------------
// Core: inject text and submit
// ---------------------------------------------------------------------------

async function injectAndSend(payload: {
  text: string;
  input: InputConfig;
  submit: SubmitConfig;
}): Promise<InjectAndSendResponse> {
  // 1. Find the input element
  let targetElement = document.querySelector(payload.input.primarySelector);

  if (!targetElement && payload.input.fallbackSelector) {
    targetElement = document.querySelector(payload.input.fallbackSelector);
  }

  if (!targetElement) {
    return { ok: false, error: '入力欄が見つかりません' };
  }

  // 2. Inject text
  injectText(targetElement, payload.text, payload.input.kind);

  // 3. Submit
  if (payload.submit.mode === 'enter') {
    submitByEnter(targetElement);
  } else if (payload.submit.mode === 'button' && payload.submit.buttonSelector) {
    const clicked = submitByButton(payload.submit.buttonSelector);
    if (!clicked) {
      return { ok: false, error: '送信ボタンが見つかりません' };
    }
  }

  return { ok: true };
}

// ---------------------------------------------------------------------------
// Text injection (PLAN.md Section 7.1)
// ---------------------------------------------------------------------------

function injectText(element: Element, text: string, kind: InputKind): void {
  (element as HTMLElement).focus();
  if (kind === 'contenteditable') {
    setContentEditableValue(element, text);
    // execCommand がイベントを発火するので、追加の dispatchInputEvents は不要
    // fallback path では setContentEditableValue 内で InputEvent を発火済み
    // change イベントのみ追加で発火
    element.dispatchEvent(new Event('change', { bubbles: true }));
  } else {
    setNativeValue(element as HTMLInputElement | HTMLTextAreaElement, text);
    dispatchInputEvents(element);
  }
}

/**
 * Set value on native <input> / <textarea> using the prototype setter.
 * This bypasses React's synthetic event system which overrides the value
 * property on the element instance. By calling the original HTMLInputElement
 * prototype setter, React's internal fiber state is correctly updated.
 */
function setNativeValue(
  element: HTMLInputElement | HTMLTextAreaElement,
  value: string,
): void {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  )?.set;
  const nativeTextAreaValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    'value',
  )?.set;

  const setter =
    element instanceof HTMLTextAreaElement
      ? nativeTextAreaValueSetter
      : nativeInputValueSetter;

  if (setter) {
    setter.call(element, value);
  } else {
    element.value = value;
  }
}

/**
 * Set value on a contenteditable element using execCommand for framework
 * compatibility (Slate/Draft.js), with direct textContent fallback.
 */
function setContentEditableValue(element: Element, text: string): void {
  const htmlEl = element as HTMLElement;
  htmlEl.focus();

  // Select all existing content
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(htmlEl);
  selection?.removeAllRanges();
  selection?.addRange(range);

  // Try execCommand first (works with most frameworks including Slate/Draft.js)
  const success = document.execCommand('insertText', false, text);
  if (!success) {
    // Fallback: direct textContent + InputEvent
    htmlEl.textContent = text;
    htmlEl.dispatchEvent(new InputEvent('input', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data: text,
    }));
  }
}

/**
 * Dispatch standard input/change events so frameworks pick up the change.
 */
function dispatchInputEvents(element: Element): void {
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

// ---------------------------------------------------------------------------
// Submit helpers (PLAN.md Section 3.6)
// ---------------------------------------------------------------------------

function submitByEnter(element: Element): void {
  const opts = {
    key: 'Enter',
    code: 'Enter',
    keyCode: 13,
    which: 13,
    bubbles: true,
    cancelable: true,
  };
  element.dispatchEvent(new KeyboardEvent('keydown', opts));
  element.dispatchEvent(new KeyboardEvent('keypress', opts));
  element.dispatchEvent(new KeyboardEvent('keyup', opts));
}

function submitByButton(buttonSelector: string): boolean {
  const button = document.querySelector(buttonSelector);
  if (button) {
    (button as HTMLElement).click();
    return true;
  }
  return false;
}
