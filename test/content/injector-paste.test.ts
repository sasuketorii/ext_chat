/**
 * Tests for tryPasteInsert branching logic (src/content/injector.ts).
 *
 * Since injector.ts does not export its internal helpers and jsdom lacks
 * ClipboardEvent / DataTransfer, we test the core branching logic directly:
 *
 *   Path 1: dispatchEvent returns false  => success (preventDefault path)
 *   Path 2: textContent changes          => success (framework updated DOM)
 *   Path 3: neither                      => failure
 *   Path 4: exception thrown             => failure (catch path)
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from 'vitest';

// ---------------------------------------------------------------------------
// Extracted branching logic from tryPasteInsert (injector.ts lines 309-328).
// The production code builds a ClipboardEvent and dispatches it. Here we
// abstract that into a function that takes a dispatch result and post-dispatch
// textContent, so we can test each branch without relying on ClipboardEvent.
// ---------------------------------------------------------------------------

/**
 * Core logic extracted from tryPasteInsert.
 * @param element    The target element
 * @param text       The text to insert
 * @param dispatchFn A function that dispatches the paste event and returns the
 *                   dispatchEvent result (true = not prevented, false = prevented).
 *                   It may also mutate element.textContent as a side effect.
 */
function tryPasteInsertCore(
  element: HTMLElement,
  text: string,
  dispatchFn: (element: HTMLElement, text: string) => boolean,
): boolean {
  try {
    const before = element.textContent || '';
    const dispatched = dispatchFn(element, text);
    // dispatchEvent returns false when preventDefault() was called.
    // Frameworks (ProseMirror etc.) handle paste this way, so treat as success.
    if (!dispatched) return true;
    // textContent changed means success
    return element.textContent !== before;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('tryPasteInsert – branching logic', () => {
  it('returns true when dispatchEvent returns false (preventDefault called)', () => {
    const el = document.createElement('div');
    el.setAttribute('contenteditable', 'true');
    el.textContent = '';

    // Simulate: framework called preventDefault, dispatchEvent returns false
    const result = tryPasteInsertCore(el, 'hello', () => false);
    expect(result).toBe(true);
  });

  it('returns true when textContent changes after dispatch', () => {
    const el = document.createElement('div');
    el.setAttribute('contenteditable', 'true');
    el.textContent = '';

    // Simulate: framework updated textContent during paste handling
    const result = tryPasteInsertCore(el, 'hello world', (elem, text) => {
      elem.textContent = text;
      return true; // not prevented
    });
    expect(result).toBe(true);
    expect(el.textContent).toBe('hello world');
  });

  it('returns false when paste has no effect and is not prevented', () => {
    const el = document.createElement('div');
    el.setAttribute('contenteditable', 'true');
    el.textContent = '';

    // Simulate: event dispatched but nothing happened
    const result = tryPasteInsertCore(el, 'hello', () => true);
    expect(result).toBe(false);
  });

  it('returns false when dispatchFn throws an exception', () => {
    const el = document.createElement('div');
    el.setAttribute('contenteditable', 'true');
    el.textContent = '';

    // Simulate: dispatchEvent (or ClipboardEvent construction) throws
    const result = tryPasteInsertCore(el, 'hello', () => {
      throw new Error('Clipboard API not supported');
    });
    expect(result).toBe(false);
  });
});
