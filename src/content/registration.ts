/**
 * Registration Mode – Content Script (IIFE)
 *
 * Injected via chrome.scripting.executeScript. On load it immediately enters
 * the "SelectingInput" state so the user can pick an input element, then a
 * submit button (or press Enter to skip). On confirmation the result is sent
 * back to the background service-worker via REGISTRATION_COMPLETE.
 *
 * CSS is imported inline by Vite at build time.
 */
import './registration.css';

import { Actions, RegistrationState, HIGHLIGHT_CLASS, OVERLAY_ID, STATUS_BAR_ID, TOAST_ID } from '../shared/constants';
import type { RegistrationStateType } from '../shared/constants';
import { generateSelector, detectInputKind, verifySelector, tryStableAttributeSelector, generateCssPath } from '../shared/selector-generator';
import { generateLabel } from '../shared/utils';
import type { InputConfig, SubmitConfig } from '../types/profile';

(function registrationMode() {
  // 多重起動ガード
  if ((window as any).__mtcb_registration_active) return;
  (window as any).__mtcb_registration_active = true;

  // -----------------------------------------------------------------------
  // State
  // -----------------------------------------------------------------------
  let state: RegistrationStateType = RegistrationState.IDLE;
  let selectedInput: InputConfig | null = null;
  let highlightedElement: Element | null = null;

  // DOM references (created on init)
  let overlayEl: HTMLDivElement | null = null;
  let statusBarEl: HTMLDivElement | null = null;

  // -----------------------------------------------------------------------
  // UI helpers
  // -----------------------------------------------------------------------

  function createOverlay(): void {
    overlayEl = document.createElement('div');
    overlayEl.id = OVERLAY_ID;
    document.documentElement.appendChild(overlayEl);
  }

  function createStatusBar(text: string): void {
    statusBarEl = document.createElement('div');
    statusBarEl.id = STATUS_BAR_ID;

    const span = document.createElement('span');
    span.className = '__mtcb-status-text';
    span.textContent = text;

    const btn = document.createElement('button');
    btn.className = '__mtcb-cancel-btn';
    btn.textContent = 'キャンセル';
    btn.addEventListener('click', cancel);

    statusBarEl.appendChild(span);
    statusBarEl.appendChild(btn);
    document.documentElement.appendChild(statusBarEl);
  }

  function updateStatusText(text: string): void {
    if (!statusBarEl) return;
    const span = statusBarEl.querySelector('.__mtcb-status-text');
    if (span) span.textContent = text;
  }

  function setHighlight(el: Element | null): void {
    if (highlightedElement) {
      highlightedElement.classList.remove(HIGHLIGHT_CLASS);
    }
    highlightedElement = el;
    if (el) {
      el.classList.add(HIGHLIGHT_CLASS);
    }
  }

  // -----------------------------------------------------------------------
  // State transitions
  // -----------------------------------------------------------------------

  function transitionTo(next: RegistrationStateType): void {
    state = next;

    switch (next) {
      case RegistrationState.SELECTING_INPUT:
        createOverlay();
        createStatusBar('ステップ 1/2: 入力欄をクリックして選択してください');
        break;
      case RegistrationState.SELECTING_SUBMIT:
        updateStatusText('ステップ 2/2: 送信ボタンをクリック（Enterキーでスキップ、Escでキャンセル）');
        break;
      case RegistrationState.CONFIRMED:
        complete();
        break;
      case RegistrationState.CANCELLED:
        cleanup();
        break;
      case RegistrationState.ERROR:
        updateStatusText('エラーが発生しました。クリーンアップ中…');
        setTimeout(cleanup, 1500);
        break;
      default:
        break;
    }
  }

  // -----------------------------------------------------------------------
  // Event handlers
  // -----------------------------------------------------------------------

  function onMouseMove(e: MouseEvent): void {
    if (
      state !== RegistrationState.SELECTING_INPUT &&
      state !== RegistrationState.SELECTING_SUBMIT
    ) {
      return;
    }

    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target || target === overlayEl || target === statusBarEl || statusBarEl?.contains(target)) {
      setHighlight(null);
      return;
    }
    setHighlight(target);
  }

  function onClick(e: MouseEvent): void {
    if (
      state !== RegistrationState.SELECTING_INPUT &&
      state !== RegistrationState.SELECTING_SUBMIT
    ) {
      return;
    }

    // Allow clicks inside the status bar (e.g. cancel button)
    if (statusBarEl?.contains(e.target as Node)) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const target = e.target as Element;

    if (state === RegistrationState.SELECTING_INPUT) {
      confirmInput(target);
    } else if (state === RegistrationState.SELECTING_SUBMIT) {
      confirmSubmitButton(target);
    }
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (state === RegistrationState.SELECTING_SUBMIT) {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        // Skip submit button selection – use Enter mode
        const submitConfig: SubmitConfig = { mode: 'auto' };
        confirmComplete(submitConfig);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
    } else if (state === RegistrationState.SELECTING_INPUT) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
    }
  }

  // -----------------------------------------------------------------------
  // Confirmation logic
  // -----------------------------------------------------------------------

  function confirmInput(target: Element): void {
    try {
      const kind = detectInputKind(target);

      // B-3: 非input要素の登録拒否
      if (kind === 'unknown') {
        updateStatusText('入力欄として使用できない要素です。input / textarea / contenteditable を選択してください');
        return; // stay in SELECTING_INPUT state
      }

      // contenteditable の場合、ルート要素に解決（子要素のセレクタ保存を防ぐ）
      let resolvedTarget = target;
      if (kind === 'contenteditable') {
        const root = target.closest('[contenteditable="true"], [contenteditable="plaintext-only"], [contenteditable=""]');
        if (root) {
          resolvedTarget = root;
        }
      }

      let selector = generateSelector(resolvedTarget);
      let verified = verifySelector(selector, resolvedTarget);

      // 属性セレクタが非ユニークの場合、CSSパスにフォールバック
      if (!verified) {
        const cssPath = generateCssPath(resolvedTarget);
        verified = verifySelector(cssPath, resolvedTarget);
        if (verified) {
          selector = cssPath;
        } else {
          transitionTo(RegistrationState.ERROR);
          return;
        }
      }

      // fallbackSelector の生成
      let fallbackSelector: string | undefined;
      const stableAttr = tryStableAttributeSelector(resolvedTarget);
      if (stableAttr && stableAttr !== selector) {
        // primary が CSS path の場合、属性セレクタを fallback に（一意に解決できる場合のみ）
        if (verifySelector(stableAttr, resolvedTarget)) {
          fallbackSelector = stableAttr;
        }
      } else if (stableAttr) {
        // primary が属性セレクタの場合、CSS path を fallback に
        const cssPath = generateCssPath(resolvedTarget);
        if (verifySelector(cssPath, resolvedTarget)) {
          fallbackSelector = cssPath;
        }
      }

      selectedInput = {
        primarySelector: selector,
        fallbackSelector,
        kind,
      };

      setHighlight(null);
      transitionTo(RegistrationState.SELECTING_SUBMIT);
    } catch {
      transitionTo(RegistrationState.ERROR);
    }
  }

  function confirmSubmitButton(target: Element): void {
    try {
      let selector = generateSelector(target);
      let verified = verifySelector(selector, target);

      // 属性セレクタが非ユニークの場合、CSSパスにフォールバック
      if (!verified) {
        const cssPath = generateCssPath(target);
        verified = verifySelector(cssPath, target);
        if (verified) {
          selector = cssPath;
        } else {
          transitionTo(RegistrationState.ERROR);
          return;
        }
      }

      const submitConfig: SubmitConfig = {
        mode: 'button',
        buttonSelector: selector,
      };

      setHighlight(null);
      confirmComplete(submitConfig);
    } catch {
      transitionTo(RegistrationState.ERROR);
    }
  }

  async function confirmComplete(submitConfig: SubmitConfig): Promise<void> {
    if (!selectedInput) {
      transitionTo(RegistrationState.ERROR);
      return;
    }

    setHighlight(null);

    try {
      const response = await chrome.runtime.sendMessage({
        action: Actions.REGISTRATION_COMPLETE,
        payload: {
          url: location.href,
          input: selectedInput,
          submit: submitConfig,
          label: generateLabel(location.href, document.title),
        },
      });
      if (response?.success === false) {
        transitionTo(RegistrationState.ERROR);
        return;
      }
      transitionTo(RegistrationState.CONFIRMED);
    } catch {
      transitionTo(RegistrationState.ERROR);
    }
  }

  // -----------------------------------------------------------------------
  // Completion / Cancellation / Cleanup
  // -----------------------------------------------------------------------

  function complete(): void {
    showToast('登録完了しました');
    cleanup();
  }

  function showToast(message: string): void {
    const toast = document.createElement('div');
    toast.id = TOAST_ID;
    toast.textContent = message;
    document.documentElement.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 2000);
  }

  function cancel(): void {
    transitionTo(RegistrationState.CANCELLED);
  }

  function cleanup(): void {
    // 多重起動ガードを解除
    (window as any).__mtcb_registration_active = false;

    // Remove event listeners
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('keydown', onKeyDown, true);

    // Remove highlight
    setHighlight(null);

    // Remove overlay
    if (overlayEl) {
      overlayEl.remove();
      overlayEl = null;
    }

    // Remove status bar
    if (statusBarEl) {
      statusBarEl.remove();
      statusBarEl = null;
    }
  }

  // -----------------------------------------------------------------------
  // Bootstrap
  // -----------------------------------------------------------------------

  document.addEventListener('click', onClick, { capture: true });
  document.addEventListener('mousemove', onMouseMove, { capture: true });
  document.addEventListener('keydown', onKeyDown, { capture: true });

  // Injection = activation: immediately enter SelectingInput
  transitionTo(RegistrationState.SELECTING_INPUT);
})();
