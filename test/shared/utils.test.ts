import { describe, it, expect } from 'vitest';
import {
  generateUUID,
  extractDomain,
  generateUrlPattern,
  generateLabel,
  matchesUrl,
} from '../../src/shared/utils';
import type { UrlMatch } from '../../src/types/profile';

describe('generateUUID', () => {
  it('returns a string matching UUID v4 format (8-4-4-4-12 hex)', () => {
    const uuid = generateUUID();
    expect(uuid).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it('returns different values on successive calls', () => {
    const a = generateUUID();
    const b = generateUUID();
    expect(a).not.toBe(b);
  });
});

describe('extractDomain', () => {
  it('returns hostname for a normal URL', () => {
    expect(extractDomain('https://example.com/path')).toBe('example.com');
  });

  it('returns hostname without port for a URL with port', () => {
    expect(extractDomain('https://example.com:8080/path')).toBe('example.com');
  });

  it('returns the input as-is for an invalid URL', () => {
    expect(extractDomain('not-a-url')).toBe('not-a-url');
  });
});

describe('generateUrlPattern', () => {
  it('replaces the last path segment with * when path exists', () => {
    expect(generateUrlPattern('https://example.com/chat/room1')).toBe(
      'https://example.com/chat/*',
    );
  });

  it('returns origin/* when there is no path segment', () => {
    expect(generateUrlPattern('https://example.com/')).toBe(
      'https://example.com/*',
    );
  });

  it('replaces only the last segment for deep paths', () => {
    expect(generateUrlPattern('https://example.com/a/b/c')).toBe(
      'https://example.com/a/b/*',
    );
  });

  it('returns the input as-is for an invalid URL', () => {
    expect(generateUrlPattern('not-a-url')).toBe('not-a-url');
  });
});

describe('matchesUrl', () => {
  describe('prefix type', () => {
    it('matches when the URL starts with the pattern', () => {
      const urlMatch: UrlMatch = {
        type: 'prefix',
        pattern: 'https://example.com/chat',
      };
      expect(matchesUrl('https://example.com/chat/room1', urlMatch)).toBe(true);
    });

    it('does not match when the URL does not start with the pattern', () => {
      const urlMatch: UrlMatch = {
        type: 'prefix',
        pattern: 'https://example.com/chat',
      };
      expect(matchesUrl('https://other.com/chat/room1', urlMatch)).toBe(false);
    });
  });

  describe('glob type', () => {
    it('matches with * wildcard', () => {
      const urlMatch: UrlMatch = {
        type: 'glob',
        pattern: 'https://example.com/*',
      };
      expect(matchesUrl('https://example.com/anything', urlMatch)).toBe(true);
    });

    it('does not match a different domain', () => {
      const urlMatch: UrlMatch = {
        type: 'glob',
        pattern: 'https://example.com/*',
      };
      expect(matchesUrl('https://other.com/anything', urlMatch)).toBe(false);
    });

    it('escapes regex special characters like dots', () => {
      const urlMatch: UrlMatch = {
        type: 'glob',
        pattern: 'https://example.com/*',
      };
      // A dot in the pattern should NOT match an arbitrary character
      expect(matchesUrl('https://exampleXcom/path', urlMatch)).toBe(false);
    });

    it('escapes question marks in the pattern', () => {
      const urlMatch: UrlMatch = {
        type: 'glob',
        pattern: 'https://example.com/search?q=test',
      };
      // ? should be literal, not regex "any single char"
      expect(matchesUrl('https://example.com/searchXq=test', urlMatch)).toBe(
        false,
      );
      expect(matchesUrl('https://example.com/search?q=test', urlMatch)).toBe(
        true,
      );
    });
  });
});

describe('generateLabel', () => {
  it('returns the first 30 characters of title when title is long', () => {
    const longTitle = 'A'.repeat(50);
    expect(generateLabel('https://example.com', longTitle)).toBe(
      'A'.repeat(30),
    );
  });

  it('returns the full title when it is 30 characters or fewer', () => {
    expect(generateLabel('https://example.com', 'Short Title')).toBe(
      'Short Title',
    );
  });

  it('returns hostname when title is empty string', () => {
    expect(generateLabel('https://example.com', '')).toBe('example.com');
  });

  it('returns hostname when title is undefined', () => {
    expect(generateLabel('https://example.com')).toBe('example.com');
  });

  it('returns hostname when title is whitespace only', () => {
    expect(generateLabel('https://example.com', '   ')).toBe('example.com');
  });
});
