/**
 * injector.ts - Content Script for text injection and form submission.
 *
 * Injected into target tabs by the service worker via chrome.scripting.executeScript.
 * Listens for INJECT_AND_SEND messages, sets the input value using React-compatible
 * native setter approach, and triggers form submission.
 */

import type { InputConfig, SubmitConfig, InputKind, KeyCombo } from '../types/profile';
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
  if (message.action === Actions.CLEAR_INPUT) {
    clearInput(message.payload)
      .then((result) => sendResponse(result))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true;
  }
}

// ---------------------------------------------------------------------------
// DOM wait helper
// ---------------------------------------------------------------------------

async function waitForElement(selector: string, timeoutMs: number = 1500): Promise<Element | null> {
  const existing = document.querySelector(selector);
  if (existing) return existing;

  return new Promise((resolve) => {
    const observeTarget = document.body || document.documentElement;
    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });
    observer.observe(observeTarget, { childList: true, subtree: true });

    setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeoutMs);
  });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/**
 * contenteditable の編集ルート要素を解決する。
 * querySelector で見つかった要素が子要素（<p>等）の場合、
 * 最も近い contenteditable な祖先を返す。
 */
function resolveContentEditableRoot(element: Element): HTMLElement {
  const htmlEl = element as HTMLElement;
  if (htmlEl.isContentEditable && htmlEl.getAttribute('contenteditable')) {
    return htmlEl;
  }
  // 祖先を辿って contenteditable ルートを見つける
  const root = htmlEl.closest('[contenteditable="true"], [contenteditable="plaintext-only"], [contenteditable=""]');
  if (root) return root as HTMLElement;
  return htmlEl;
}

/**
 * ボタンが有効になるまで待機（disabled/aria-disabled の解除を監視）
 */
async function waitForButtonEnabled(selector: string, timeoutMs: number = 1000): Promise<HTMLElement | null> {
  const el = await waitForElement(selector, timeoutMs);
  if (!el) return null;

  const htmlEl = el as HTMLElement;
  const btn = htmlEl as HTMLButtonElement;

  // 既に有効なら即返す
  if (!btn.disabled && btn.getAttribute('aria-disabled') !== 'true') {
    return htmlEl;
  }

  // MutationObserver で disabled 解除を待つ
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (!btn.disabled && btn.getAttribute('aria-disabled') !== 'true') {
        observer.disconnect();
        resolve(htmlEl);
      }
    });
    observer.observe(htmlEl, { attributes: true, attributeFilter: ['disabled', 'aria-disabled'] });

    setTimeout(() => {
      observer.disconnect();
      // タイムアウト時、ボタンがまだ無効なら null を返す
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') {
        resolve(null);
      } else {
        resolve(htmlEl);
      }
    }, timeoutMs);
  });
}

// ---------------------------------------------------------------------------
// Core: inject text and submit
// ---------------------------------------------------------------------------

async function injectAndSend(payload: {
  text: string;
  input: InputConfig;
  submit: SubmitConfig;
  withSubmit?: boolean;
}): Promise<InjectAndSendResponse> {
  // 1. Find the input element (wait for SPA rendering)
  let targetElement = await waitForElement(payload.input.primarySelector);

  if (!targetElement && payload.input.fallbackSelector) {
    targetElement = await waitForElement(payload.input.fallbackSelector);
  }

  if (!targetElement) {
    return { ok: false, error: '入力欄が見つかりません' };
  }

  // 2. Inject text
  injectText(targetElement, payload.text, payload.input.kind);

  // 3. Submit (only when withSubmit is true)
  if (payload.withSubmit !== false) {
    // テキスト注入後、フレームワークの状態更新を待つ
    await nextAnimationFrame();
    await new Promise((resolve) => setTimeout(resolve, 100));

    if (payload.submit.mode === 'enter') {
      // Prefer form.requestSubmit() when input is inside a form
      const form = targetElement.closest('form');
      if (form) {
        try {
          form.requestSubmit();
        } catch {
          // requestSubmit not supported – fall back to Enter key
          submitByEnter(targetElement);
        }
      } else {
        submitByEnter(targetElement);
      }
    } else if (payload.submit.mode === 'auto') {
      const result = await submitAuto(targetElement);
      return { ok: result.ok, usedSubmitMethod: result.method };
    } else if (payload.submit.mode === 'key-combo' && payload.submit.keyCombo) {
      submitByKeyCombo(targetElement, payload.submit.keyCombo);
    } else if (payload.submit.mode === 'button' && payload.submit.buttonSelector) {
      // Wait for the submit button to become enabled
      const button = await waitForButtonEnabled(payload.submit.buttonSelector);
      if (button) {
        button.click();
      } else {
        return { ok: false, error: '送信ボタンが見つかりません' };
      }
    }
  }

  return { ok: true };
}

// ---------------------------------------------------------------------------
// Text injection (PLAN.md Section 7.1)
// ---------------------------------------------------------------------------

function injectText(element: Element, text: string, kind: InputKind): void {
  if (kind === 'contenteditable') {
    // contenteditable はルート要素を解決してから処理
    setContentEditableValue(element, text);
    // setContentEditableValue 内で beforeinput/input を発火済み
    // change イベントも追加
    element.dispatchEvent(new Event('change', { bubbles: true }));
  } else {
    (element as HTMLElement).focus();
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
 * compatibility (Slate/Draft.js/ProseMirror/Tiptap), with paste and
 * direct textContent fallbacks.
 */
function setContentEditableValue(element: Element, text: string): void {
  const htmlEl = resolveContentEditableRoot(element);
  htmlEl.focus();

  // 既存コンテンツを全選択
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(htmlEl);
  selection?.removeAllRanges();
  selection?.addRange(range);

  // 元のコンテンツを記録
  const beforeContent = htmlEl.textContent || '';

  // beforeinput イベントを発火（ProseMirror/Tiptap が利用）
  const beforeInputEvent = new InputEvent('beforeinput', {
    bubbles: true,
    cancelable: true,
    inputType: 'insertText',
    data: text,
  });
  const wasNotPrevented = htmlEl.dispatchEvent(beforeInputEvent);
  // dispatchEvent returns false if preventDefault() was called
  // If prevented, the framework handled the insertion

  if (wasNotPrevented) {
    // フレームワークが beforeinput を preventDefault しなかった場合
    // 念のため textContent チェックも行う（preventDefault せずに内部stateだけ更新するケース対策）
    const afterBeforeInput = htmlEl.textContent || '';
    const alreadyInserted = afterBeforeInput !== beforeContent && afterBeforeInput.includes(text);

    if (!alreadyInserted) {
      // 方法1: execCommand (ブラウザネイティブ、多くのエディタで動作)
      const success = document.execCommand('insertText', false, text);

      if (!success) {
        // 方法2: ClipboardEvent による paste 模倣
        const pasteSuccess = tryPasteInsert(htmlEl, text);
        if (!pasteSuccess) {
          // 方法3: 直接 textContent 設定（最終フォールバック）
          htmlEl.textContent = text;
        }
      }
    }
  }
  // else: フレームワークが preventDefault() で処理済み → 挿入スキップ

  // input イベントを必ず発火（フレームワークによっては必要）
  htmlEl.dispatchEvent(new InputEvent('input', {
    bubbles: true,
    cancelable: false,
    inputType: 'insertText',
    data: text,
  }));
}

/**
 * ClipboardEvent paste を模倣してテキストを挿入
 */
function tryPasteInsert(element: HTMLElement, text: string): boolean {
  try {
    const before = element.textContent || '';
    const dt = new DataTransfer();
    dt.setData('text/plain', text);
    const pasteEvent = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      clipboardData: dt,
    });
    const dispatched = element.dispatchEvent(pasteEvent);
    // dispatchEvent は preventDefault() が呼ばれた場合に false を返す。
    // フレームワーク（ProseMirror等）が paste をハンドルした場合は false が返るので成功と判定。
    if (!dispatched) return true;
    // textContent が変化していれば成功
    return element.textContent !== before;
  } catch {
    return false;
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

/**
 * 要素が可視かどうかを判定する。
 * offsetParent が null でも position: fixed / sticky の場合は可視とみなす。
 */
function isElementVisible(el: HTMLElement): boolean {
  if (el.hidden) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (el.offsetParent !== null) return true;
  // position: fixed/sticky の要素は offsetParent が null だが可視の場合がある
  return style.position === 'fixed' || style.position === 'sticky';
}

/**
 * 送信ボタン候補を自動検出する。
 * 入力要素の近傍から狭いスコープ順に検索し、別コンテキストのボタン誤クリックを防ぐ。
 */
function findSendButtonCandidate(targetElement: Element): HTMLElement | null {
  const selectors = [
    'button[type="submit"]',
    'button[data-testid*="send"]',
    'button[aria-label*="送信"]',
    'button[aria-label*="Send"]',
    'button[aria-label*="send"]',
  ];

  // 狭いスコープから順に検索
  const scopes = [
    targetElement.closest('form'),
    targetElement.closest('[role="dialog"]'),
    targetElement.closest('main, [role="main"]'),
    targetElement.closest('section'),
    targetElement.parentElement,
  ].filter(Boolean) as Element[];

  for (const scope of scopes) {
    for (const sel of selectors) {
      const el = scope.querySelector(sel) as HTMLElement | null;
      if (el && isElementVisible(el) &&
          !(el as HTMLButtonElement).disabled &&
          el.getAttribute('aria-disabled') !== 'true') {
        return el;
      }
    }
  }
  return null;
}

/**
 * mode === 'auto' の送信フォールバック
 * 1. form.requestSubmit()
 * 2. 送信ボタン自動検出 → click
 * 3. Enter キー fallback
 */
async function submitAuto(targetElement: Element): Promise<{ ok: boolean; method?: string }> {
  // 1. form.requestSubmit()
  const form = targetElement.closest('form');
  if (form) {
    try { form.requestSubmit(); return { ok: true, method: 'requestSubmit' }; } catch { /* next */ }
  }

  // 2. 送信ボタン自動検出
  const btn = findSendButtonCandidate(targetElement);
  if (btn) {
    btn.click();
    return { ok: true, method: 'button-auto' };
  }

  // 3. Enter fallback
  submitByEnter(targetElement);
  return { ok: true, method: 'enter' };
}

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

/** key -> code マッピング */
function keyToCode(key: string): string {
  const map: Record<string, string> = {
    Enter: 'Enter', Tab: 'Tab', Escape: 'Escape',
    ' ': 'Space', Backspace: 'Backspace', Delete: 'Delete',
    ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown',
    ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight',
  };
  if (map[key]) return map[key];
  // アルファベットキー
  if (key.length === 1 && /[a-zA-Z]/.test(key)) return `Key${key.toUpperCase()}`;
  // 数字キー
  if (key.length === 1 && /[0-9]/.test(key)) return `Digit${key}`;
  return key;
}

/** key -> keyCode マッピング */
function keyToKeyCode(key: string): number {
  if (key === 'Enter') return 13;
  if (key === 'Tab') return 9;
  if (key === 'Escape') return 27;
  if (key === ' ') return 32;
  if (key === 'Backspace') return 8;
  if (key.length === 1) return key.toUpperCase().charCodeAt(0);
  return 0;
}

function submitByKeyCombo(element: Element, keyCombo: KeyCombo): void {
  const opts: KeyboardEventInit = {
    key: keyCombo.key,
    code: keyToCode(keyCombo.key),
    keyCode: keyToKeyCode(keyCombo.key),
    which: keyToKeyCode(keyCombo.key),
    ctrlKey: keyCombo.ctrlKey ?? false,
    metaKey: keyCombo.metaKey ?? false,
    shiftKey: keyCombo.shiftKey ?? false,
    altKey: keyCombo.altKey ?? false,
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

// ---------------------------------------------------------------------------
// Clear input
// ---------------------------------------------------------------------------

async function clearInput(payload: {
  input: InputConfig;
}): Promise<InjectAndSendResponse> {
  let targetElement = await waitForElement(payload.input.primarySelector);
  if (!targetElement && payload.input.fallbackSelector) {
    targetElement = await waitForElement(payload.input.fallbackSelector);
  }
  if (!targetElement) {
    return { ok: false, error: '入力欄が見つかりません' };
  }

  // テキストをクリア（空文字列を注入）
  injectText(targetElement, '', payload.input.kind);
  return { ok: true };
}
