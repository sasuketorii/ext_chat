// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateSelector,
  tryStableAttributeSelector,
  generateCssPath,
  detectInputKind,
  verifySelector,
} from '../../src/shared/selector-generator';

// jsdom does not implement CSS.escape; provide a minimal polyfill.
if (typeof globalThis.CSS === 'undefined') {
  (globalThis as any).CSS = {};
}
if (typeof CSS.escape !== 'function') {
  // Simple polyfill: only escapes what's needed for our tests
  CSS.escape = (value: string) => {
    return value.replace(/([^\w-])/g, '\\$1');
  };
}

// Helper: create an element and attach it to document.body
function createElement(
  tag: string,
  attrs: Record<string, string> = {},
  parent?: Element,
): Element {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
  (parent ?? document.body).appendChild(el);
  return el;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('tryStableAttributeSelector', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns #<id> when the element has an id', () => {
    const el = createElement('div', { id: 'my-id' });
    expect(tryStableAttributeSelector(el)).toBe('#my-id');
  });

  it('returns [data-testid="..."] when element has data-testid', () => {
    const el = createElement('div', { 'data-testid': 'login-btn' });
    expect(tryStableAttributeSelector(el)).toBe('[data-testid="login-btn"]');
  });

  it('returns [aria-label="..."] when element has aria-label', () => {
    const el = createElement('button', { 'aria-label': 'Submit' });
    expect(tryStableAttributeSelector(el)).toBe('[aria-label="Submit"]');
  });

  it('returns tag[name="..."] when element has name attribute', () => {
    const el = createElement('input', { name: 'username' });
    expect(tryStableAttributeSelector(el)).toBe('input[name="username"]');
  });

  it('returns null when no stable attribute exists', () => {
    const el = createElement('span');
    expect(tryStableAttributeSelector(el)).toBeNull();
  });
});

describe('generateCssPath', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns tag:nth-child(n) for a direct child of body', () => {
    const el = createElement('div');
    const path = generateCssPath(el);
    // The path should end with div:nth-child(1)
    expect(path).toContain('div:nth-child(1)');
    // Should be able to find the element using the generated path
    expect(document.querySelector(path)).toBe(el);
  });

  it('returns a nested path for deeply nested elements', () => {
    const outer = createElement('section');
    const inner = createElement('article', {}, outer);
    const target = createElement('p', {}, inner);

    const path = generateCssPath(target);
    expect(path).toContain('p:nth-child(1)');
    expect(path).toContain('article:nth-child(1)');
    expect(document.querySelector(path)).toBe(target);
  });

  it('uses ancestor id as starting anchor when present', () => {
    const wrapper = createElement('div', { id: 'wrapper' });
    const child = createElement('span', {}, wrapper);

    const path = generateCssPath(child);
    expect(path).toMatch(/^#wrapper/);
    expect(path).toContain('span:nth-child(1)');
    expect(document.querySelector(path)).toBe(child);
  });
});

describe('generateSelector', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('prefers id when present', () => {
    const el = createElement('div', { id: 'main' });
    expect(generateSelector(el)).toBe('#main');
  });

  it('prefers data-testid over aria-label', () => {
    const el = createElement('div', {
      'data-testid': 'card',
      'aria-label': 'Card',
    });
    expect(generateSelector(el)).toBe('[data-testid="card"]');
  });

  it('prefers aria-label over name', () => {
    const el = createElement('input', {
      'aria-label': 'Email',
      name: 'email',
    });
    expect(generateSelector(el)).toBe('[aria-label="Email"]');
  });

  it('prefers name over CSS path', () => {
    const el = createElement('input', { name: 'password' });
    expect(generateSelector(el)).toBe('input[name="password"]');
  });

  it('falls back to CSS path when no stable attribute exists', () => {
    const el = createElement('div');
    const selector = generateSelector(el);
    // Should not match any stable attribute pattern
    expect(selector).not.toMatch(/^#/);
    expect(selector).not.toContain('data-testid');
    expect(selector).not.toContain('aria-label');
    expect(selector).not.toContain('[name=');
    // Should still resolve to the element
    expect(document.querySelector(selector)).toBe(el);
  });
});

describe('detectInputKind', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns "textarea" for <textarea>', () => {
    const el = createElement('textarea');
    expect(detectInputKind(el)).toBe('textarea');
  });

  it('returns "input_text" for <input type="text">', () => {
    const el = createElement('input', { type: 'text' });
    expect(detectInputKind(el)).toBe('input_text');
  });

  it('returns "input_text" for <input> without type attribute', () => {
    const el = createElement('input');
    expect(detectInputKind(el)).toBe('input_text');
  });

  it('returns "contenteditable" for contenteditable="true"', () => {
    const el = createElement('div', { contenteditable: 'true' });
    expect(detectInputKind(el)).toBe('contenteditable');
  });

  it('returns "contenteditable" for contenteditable=""', () => {
    const el = createElement('div', { contenteditable: '' });
    expect(detectInputKind(el)).toBe('contenteditable');
  });

  it('returns "contenteditable" for contenteditable="plaintext-only"', () => {
    const el = createElement('div', { contenteditable: 'plaintext-only' });
    expect(detectInputKind(el)).toBe('contenteditable');
  });

  it('returns "unknown" for a plain <div>', () => {
    const el = createElement('div');
    expect(detectInputKind(el)).toBe('unknown');
  });
});

describe('verifySelector', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns the element when selector matches', () => {
    const el = createElement('div', { id: 'target' });
    expect(verifySelector('#target')).toBe(el);
  });

  it('returns null when selector does not match anything', () => {
    expect(verifySelector('#nonexistent')).toBeNull();
  });

  it('returns null for an invalid selector', () => {
    expect(verifySelector('[[[invalid')).toBeNull();
  });
});

describe('verifySelector with expectedElement', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns element when selector matches expected element', () => {
    const div = document.createElement('div');
    div.id = 'verify-test';
    document.body.appendChild(div);

    const result = verifySelector('#verify-test', div);
    expect(result).toBe(div);

    div.remove();
  });

  it('returns null when selector matches different element', () => {
    const div1 = document.createElement('div');
    div1.id = 'verify-mismatch';
    document.body.appendChild(div1);

    const div2 = document.createElement('div');

    const result = verifySelector('#verify-mismatch', div2);
    expect(result).toBeNull();

    div1.remove();
  });

  it('returns null when selector matches multiple elements', () => {
    const div1 = document.createElement('div');
    div1.className = 'multi-match';
    const div2 = document.createElement('div');
    div2.className = 'multi-match';
    document.body.appendChild(div1);
    document.body.appendChild(div2);

    const result = verifySelector('.multi-match');
    expect(result).toBeNull();

    div1.remove();
    div2.remove();
  });
});
