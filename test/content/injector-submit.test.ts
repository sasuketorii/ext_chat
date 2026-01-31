/**
 * Tests for findSendButtonCandidate logic (src/content/injector.ts).
 *
 * Since injector.ts does not export its internal helpers, we replicate the
 * findSendButtonCandidate algorithm here to verify its behaviour in a
 * jsdom environment.
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect } from 'vitest';

// ---------------------------------------------------------------------------
// Replicated logic from injector.ts – isElementVisible + findSendButtonCandidate
// ---------------------------------------------------------------------------

function isElementVisible(el: HTMLElement): boolean {
  if (el.hidden) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (el.offsetParent !== null) return true;
  // position: fixed / sticky の要素は offsetParent が null だが可視
  return style.position === 'fixed' || style.position === 'sticky';
}

function findSendButtonCandidate(targetElement: Element): HTMLElement | null {
  const selectors = [
    'button[type="submit"]',
    'button[data-testid*="send"]',
    'button[aria-label*="送信"]',
    'button[aria-label*="Send"]',
    'button[aria-label*="send"]',
  ];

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
      if (
        el &&
        isElementVisible(el) &&
        !(el as HTMLButtonElement).disabled &&
        el.getAttribute('aria-disabled') !== 'true'
      ) {
        return el;
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('findSendButtonCandidate', () => {
  it('form 内の有効な submit ボタンを検出する', () => {
    document.body.innerHTML = `
      <form>
        <textarea id="input"></textarea>
        <button type="submit" id="send-btn">送信</button>
      </form>
    `;
    const input = document.getElementById('input')!;
    const btn = document.getElementById('send-btn')!;
    // jsdom では offsetParent が常に null なのでスタブする
    Object.defineProperty(btn, 'offsetParent', { value: document.body, configurable: true });
    const result = findSendButtonCandidate(input);
    expect(result).toBe(btn);
  });

  it('does not select a button outside the scoped ancestor (form)', () => {
    document.body.innerHTML = `
      <div>
        <form id="form1">
          <input id="target" />
        </form>
        <div id="outside">
          <button type="submit" id="outside-btn">Submit</button>
        </div>
      </div>
    `;
    const target = document.getElementById('target')!;
    const outsideBtn = document.getElementById('outside-btn')!;
    // Make the outside button visible so the test validates scoping, not visibility
    Object.defineProperty(outsideBtn, 'offsetParent', { value: document.body, configurable: true });
    const result = findSendButtonCandidate(target);
    // The button is outside the form scope, so it should NOT be found
    expect(result?.id).not.toBe('outside-btn');
  });

  it('does not select a disabled button', () => {
    document.body.innerHTML = `
      <form>
        <input id="target" />
        <button type="submit" disabled id="disabled-btn">Submit</button>
      </form>
    `;
    const target = document.getElementById('target')!;
    const btn = document.getElementById('disabled-btn')!;
    // Make button visible so the test validates disabled filtering, not visibility
    Object.defineProperty(btn, 'offsetParent', { value: document.body, configurable: true });
    const result = findSendButtonCandidate(target);
    // Disabled buttons should be excluded
    expect(result).toBeNull();
  });

  it('does not select an aria-disabled button', () => {
    document.body.innerHTML = `
      <form>
        <input id="target" />
        <button type="submit" aria-disabled="true" id="aria-btn">Submit</button>
      </form>
    `;
    const target = document.getElementById('target')!;
    const btn = document.getElementById('aria-btn')!;
    // Make button visible so the test validates aria-disabled filtering, not visibility
    Object.defineProperty(btn, 'offsetParent', { value: document.body, configurable: true });
    const result = findSendButtonCandidate(target);
    // aria-disabled="true" buttons should be excluded
    expect(result).toBeNull();
  });
});
