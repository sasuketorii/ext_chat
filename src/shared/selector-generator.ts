import type { InputKind } from '../types/profile';

/**
 * Generate a stable CSS selector for the given element.
 *
 * Priority:
 *  1. #id
 *  2. [data-testid="..."]
 *  3. [aria-label="..."]
 *  4. tag[name="..."]
 *  5. Full CSS path via generateCssPath()
 */
export function generateSelector(element: Element): string {
  const stable = tryStableAttributeSelector(element);
  if (stable) return stable;
  return generateCssPath(element);
}

/**
 * Attempt to build a selector from well-known stable attributes.
 * Returns null when no stable attribute is found.
 */
export function tryStableAttributeSelector(element: Element): string | null {
  // 1. id
  if (element.id) {
    return `#${CSS.escape(element.id)}`;
  }

  // 2. data-testid
  const testId = element.getAttribute('data-testid');
  if (testId) {
    return `[data-testid="${CSS.escape(testId)}"]`;
  }

  // 3. aria-label
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel) {
    return `[aria-label="${CSS.escape(ariaLabel)}"]`;
  }

  // 4. name attribute (scoped by tag)
  const name = element.getAttribute('name');
  if (name) {
    const tag = element.tagName.toLowerCase();
    return `${tag}[name="${CSS.escape(name)}"]`;
  }

  // 5. role attribute (scoped by tag)
  const role = element.getAttribute('role');
  if (role) {
    const tag = element.tagName.toLowerCase();
    return `${tag}[role="${CSS.escape(role)}"]`;
  }

  return null;
}

/**
 * Build a CSS path from the root (or nearest ancestor with an id) to the
 * target element using tag:nth-child(n) notation.
 */
export function generateCssPath(element: Element): string {
  const parts: string[] = [];
  let current: Element | null = element;

  while (current && current !== document.documentElement) {
    const tag = current.tagName.toLowerCase();

    // If this ancestor has an id, use it as the starting anchor
    if (current.id && current !== element) {
      parts.unshift(`#${CSS.escape(current.id)}`);
      break;
    }

    const parent = current.parentElement;
    if (parent) {
      const children = Array.from(parent.children);
      const index = children.indexOf(current) + 1;
      parts.unshift(`${tag}:nth-child(${index})`);
    } else {
      parts.unshift(tag);
    }

    current = parent;
  }

  return parts.join(' > ');
}

/**
 * Detect the kind of input element.
 */
export function detectInputKind(element: Element): InputKind {
  const tag = element.tagName.toLowerCase();

  if (tag === 'textarea') {
    return 'textarea';
  }

  if (tag === 'input') {
    const type = (element.getAttribute('type') || 'text').toLowerCase();
    const textLikeTypes = ['text', '', 'search', 'email', 'url', 'tel'];
    if (textLikeTypes.includes(type)) {
      return 'input_text';
    }
  }

  if (
    (element as HTMLElement).isContentEditable ||
    element.getAttribute('contenteditable') === 'true' ||
    element.getAttribute('contenteditable') === '' ||
    element.getAttribute('contenteditable') === 'plaintext-only'
  ) {
    return 'contenteditable';
  }

  return 'unknown';
}

/**
 * Verify that a selector resolves to an element in the current document.
 */
export function verifySelector(selector: string, expectedElement?: Element): Element | null {
  try {
    const matches = document.querySelectorAll(selector);
    if (matches.length === 0) return null;
    if (matches.length > 1) return null; // 非ユニーク
    const found = matches[0];
    if (expectedElement && found !== expectedElement) return null;
    return found;
  } catch {
    return null;
  }
}
