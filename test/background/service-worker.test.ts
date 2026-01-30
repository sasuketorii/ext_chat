import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

// ---------------------------------------------------------------------------
// Chrome API mock
// ---------------------------------------------------------------------------

let mockStorage: Record<string, unknown> = {};

const chromeMock = {
  storage: {
    local: {
      get: vi.fn((keys: string | string[]) => {
        if (typeof keys === 'string') {
          return Promise.resolve({ [keys]: mockStorage[keys] });
        }
        const result: Record<string, unknown> = {};
        for (const key of keys) {
          result[key] = mockStorage[key];
        }
        return Promise.resolve(result);
      }),
      set: vi.fn((items: Record<string, unknown>) => {
        Object.assign(mockStorage, items);
        return Promise.resolve();
      }),
    },
  },
  tabs: {
    query: vi.fn(() => Promise.resolve([])),
    sendMessage: vi.fn(() => Promise.resolve({ ok: true })),
  },
  scripting: {
    executeScript: vi.fn(() => Promise.resolve()),
  },
  sidePanel: {
    setPanelBehavior: vi.fn(),
  },
  runtime: {
    onMessage: {
      addListener: vi.fn(),
    },
  },
};

// Must set chrome global before importing the module
(globalThis as Record<string, unknown>).chrome = chromeMock;

// Also mock crypto.randomUUID since it's used by generateUUID
if (typeof globalThis.crypto === 'undefined') {
  (globalThis as Record<string, unknown>).crypto = {
    randomUUID: () => '00000000-0000-4000-8000-000000000001',
  };
} else if (!globalThis.crypto.randomUUID) {
  globalThis.crypto.randomUUID = (() => '00000000-0000-4000-8000-000000000001') as () => `${string}-${string}-${string}-${string}-${string}`;
}

// ---------------------------------------------------------------------------
// Helper: import the module and capture the message handler
// ---------------------------------------------------------------------------

let messageHandler: (
  message: Record<string, unknown>,
  sender: Record<string, unknown>,
  sendResponse: (response?: unknown) => void,
) => boolean | void;

/**
 * Send a message to the handler and return the response.
 * The handler calls sendResponse asynchronously, so we use a promise.
 */
function sendMessage(
  message: Record<string, unknown>,
  sender: Record<string, unknown> = {},
): Promise<unknown> {
  return new Promise((resolve) => {
    messageHandler(message, sender, resolve);
  });
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe('service-worker', () => {
  beforeEach(async () => {
    // Reset storage
    mockStorage = {};

    // Reset all mocks
    vi.clearAllMocks();

    // Re-setup default mock implementations (clearAllMocks resets them)
    (chromeMock.storage.local.get as Mock).mockImplementation(
      (keys: string | string[]) => {
        if (typeof keys === 'string') {
          return Promise.resolve({ [keys]: mockStorage[keys] });
        }
        const result: Record<string, unknown> = {};
        for (const key of keys) {
          result[key] = mockStorage[key];
        }
        return Promise.resolve(result);
      },
    );
    (chromeMock.storage.local.set as Mock).mockImplementation(
      (items: Record<string, unknown>) => {
        Object.assign(mockStorage, items);
        return Promise.resolve();
      },
    );
    (chromeMock.tabs.query as Mock).mockResolvedValue([]);
    (chromeMock.tabs.sendMessage as Mock).mockResolvedValue({ ok: true });
    (chromeMock.scripting.executeScript as Mock).mockResolvedValue(undefined);

    // Re-import the module to re-register the listener
    // We need to reset modules so the side effects run again
    vi.resetModules();
    (globalThis as Record<string, unknown>).chrome = chromeMock;

    await import('../../src/background/service-worker');

    // Capture the message handler registered via addListener
    const calls = chromeMock.runtime.onMessage.addListener.mock.calls;
    messageHandler = calls[calls.length - 1][0];
  });

  // =========================================================================
  // Storage operations
  // =========================================================================

  describe('GET_PROFILES', () => {
    it('空ストレージからは空オブジェクトを返す', async () => {
      const res = await sendMessage({ action: 'GET_PROFILES' });
      expect(res).toEqual({ profiles: {} });
    });

    it('保存済みプロファイルを返す', async () => {
      const profiles = {
        p1: {
          profileId: 'p1',
          label: 'Test',
          urlMatch: { type: 'glob', pattern: 'https://example.com/*' },
          input: { primarySelector: '#input', kind: 'textarea' },
          submit: { mode: 'enter' },
          createdAt: 1000,
          updatedAt: 1000,
        },
      };
      mockStorage['profiles'] = profiles;

      const res = (await sendMessage({ action: 'GET_PROFILES' })) as {
        profiles: Record<string, unknown>;
      };
      expect(res.profiles).toEqual(profiles);
    });
  });

  describe('SAVE_SELECTIONS', () => {
    it('選択状態を保存し success: true を返す', async () => {
      const res = await sendMessage({
        action: 'SAVE_SELECTIONS',
        payload: { selectedProfileIds: ['p1', 'p2'] },
      });
      expect(res).toEqual({ success: true });
      expect(mockStorage['selections']).toEqual({
        selectedProfileIds: ['p1', 'p2'],
      });
    });
  });

  describe('GET_SELECTIONS', () => {
    it('保存済みの選択状態を取得する', async () => {
      mockStorage['selections'] = { selectedProfileIds: ['p1'] };

      const res = await sendMessage({ action: 'GET_SELECTIONS' });
      expect(res).toEqual({ selectedProfileIds: ['p1'] });
    });

    it('未保存の場合は空配列を返す', async () => {
      const res = await sendMessage({ action: 'GET_SELECTIONS' });
      expect(res).toEqual({ selectedProfileIds: [] });
    });
  });

  describe('DELETE_PROFILE', () => {
    it('プロファイルを削除する', async () => {
      mockStorage['profiles'] = {
        p1: { profileId: 'p1', label: 'A' },
        p2: { profileId: 'p2', label: 'B' },
      };

      const res = await sendMessage({
        action: 'DELETE_PROFILE',
        payload: { profileId: 'p1' },
      });
      expect(res).toEqual({ success: true });

      // Verify p1 is gone, p2 remains
      const getRes = (await sendMessage({ action: 'GET_PROFILES' })) as {
        profiles: Record<string, unknown>;
      };
      expect(getRes.profiles).not.toHaveProperty('p1');
      expect(getRes.profiles).toHaveProperty('p2');
    });
  });

  describe('GET_TABS', () => {
    it('タブ一覧を返す', async () => {
      const fakeTabs = [
        { id: 1, url: 'https://example.com' },
        { id: 2, url: 'https://other.com' },
      ];
      (chromeMock.tabs.query as Mock).mockResolvedValue(fakeTabs);

      const res = (await sendMessage({ action: 'GET_TABS' })) as {
        tabs: unknown[];
      };
      expect(res.tabs).toEqual(fakeTabs);
      expect(chromeMock.tabs.query).toHaveBeenCalledWith({
        currentWindow: true,
      });
    });
  });

  // =========================================================================
  // START_REGISTRATION
  // =========================================================================

  describe('START_REGISTRATION', () => {
    it('スクリプト注入して success: true を返す', async () => {
      const res = await sendMessage({
        action: 'START_REGISTRATION',
        payload: { tabId: 42 },
      });
      expect(res).toEqual({ success: true });
      expect(chromeMock.scripting.executeScript).toHaveBeenCalledWith({
        target: { tabId: 42 },
        files: ['content/registration.js'],
        world: 'ISOLATED',
      });
    });

    it('スクリプト注入失敗時は success: false を返す', async () => {
      (chromeMock.scripting.executeScript as Mock).mockRejectedValue(
        new Error('injection failed'),
      );

      const res = (await sendMessage({
        action: 'START_REGISTRATION',
        payload: { tabId: 42 },
      })) as { success: boolean; error?: string };
      expect(res.success).toBe(false);
      expect(res.error).toBeDefined();
    });
  });

  // =========================================================================
  // REGISTRATION_COMPLETE
  // =========================================================================

  describe('REGISTRATION_COMPLETE', () => {
    it('プロファイルを保存する', async () => {
      const res = await sendMessage(
        {
          action: 'REGISTRATION_COMPLETE',
          payload: {
            url: 'https://chat.example.com/room/123',
            input: { primarySelector: '#msg', kind: 'textarea' },
            submit: { mode: 'enter' },
            label: 'ChatRoom',
          },
        },
        { tab: { id: 10 } },
      );
      expect(res).toEqual({ success: true });

      // Verify the profile was saved
      const getRes = (await sendMessage({ action: 'GET_PROFILES' })) as {
        profiles: Record<string, unknown>;
      };
      const profileIds = Object.keys(getRes.profiles);
      expect(profileIds).toHaveLength(1);
    });
  });

  // =========================================================================
  // BROADCAST_SEND
  // =========================================================================

  describe('BROADCAST_SEND', () => {
    const profile1 = {
      profileId: 'p1',
      label: 'Chat1',
      urlMatch: { type: 'glob', pattern: 'https://chat1.example.com/*' },
      input: { primarySelector: '#input', kind: 'textarea' as const },
      submit: { mode: 'enter' as const },
      createdAt: 1000,
      updatedAt: 1000,
    };

    const profile2 = {
      profileId: 'p2',
      label: 'Chat2',
      urlMatch: { type: 'glob', pattern: 'https://chat2.example.com/*' },
      input: { primarySelector: '#msg', kind: 'textarea' as const },
      submit: { mode: 'button' as const, buttonSelector: '#send' },
      createdAt: 2000,
      updatedAt: 2000,
    };

    it('全成功: success=N, failure=0', async () => {
      mockStorage['profiles'] = { p1: profile1, p2: profile2 };
      (chromeMock.tabs.query as Mock).mockResolvedValue([
        { id: 1, url: 'https://chat1.example.com/room' },
        { id: 2, url: 'https://chat2.example.com/room' },
      ]);
      (chromeMock.tabs.sendMessage as Mock).mockResolvedValue({ ok: true });

      const res = (await sendMessage({
        action: 'BROADCAST_SEND',
        payload: { text: 'hello', targetProfileIds: ['p1', 'p2'] },
      })) as { total: number; success: number; failure: number; results: unknown[] };

      expect(res.total).toBe(2);
      expect(res.success).toBe(2);
      expect(res.failure).toBe(0);
    });

    it('部分失敗: success=X, failure=Y', async () => {
      mockStorage['profiles'] = { p1: profile1, p2: profile2 };
      (chromeMock.tabs.query as Mock).mockResolvedValue([
        { id: 1, url: 'https://chat1.example.com/room' },
        { id: 2, url: 'https://chat2.example.com/room' },
      ]);
      // p1 succeeds, p2 fails
      (chromeMock.tabs.sendMessage as Mock).mockImplementation(
        (tabId: number) => {
          if (tabId === 1) return Promise.resolve({ ok: true });
          return Promise.resolve({ ok: false, error: 'send failed' });
        },
      );

      const res = (await sendMessage({
        action: 'BROADCAST_SEND',
        payload: { text: 'hello', targetProfileIds: ['p1', 'p2'] },
      })) as { total: number; success: number; failure: number; results: Array<{ profileId: string; ok: boolean }> };

      expect(res.total).toBe(2);
      expect(res.success).toBe(1);
      expect(res.failure).toBe(1);
    });

    it('プロファイル不明: error メッセージ付き', async () => {
      mockStorage['profiles'] = {};

      const res = (await sendMessage({
        action: 'BROADCAST_SEND',
        payload: { text: 'hello', targetProfileIds: ['unknown_id'] },
      })) as { total: number; success: number; failure: number; results: Array<{ profileId: string; ok: boolean; error?: string }> };

      expect(res.total).toBe(1);
      expect(res.failure).toBe(1);
      expect(res.results[0].error).toBe('プロファイル不明');
    });

    it('タブが見つからない: error メッセージ付き', async () => {
      mockStorage['profiles'] = { p1: profile1 };
      // No matching tabs
      (chromeMock.tabs.query as Mock).mockResolvedValue([
        { id: 99, url: 'https://unrelated.example.com/' },
      ]);

      const res = (await sendMessage({
        action: 'BROADCAST_SEND',
        payload: { text: 'hello', targetProfileIds: ['p1'] },
      })) as { total: number; success: number; failure: number; results: Array<{ profileId: string; ok: boolean; error?: string }> };

      expect(res.total).toBe(1);
      expect(res.failure).toBe(1);
      expect(res.results[0].error).toBe('タブが見つからない');
    });

    it('権限外URLの場合はエラーを返す', async () => {
      mockStorage['profiles'] = {
        p1: {
          ...profile1,
          urlMatch: { type: 'prefix', pattern: 'chrome://' },
        },
      };
      (chromeMock.tabs.query as Mock).mockResolvedValue([
        { id: 1, url: 'chrome://extensions' },
      ]);

      const res = (await sendMessage({
        action: 'BROADCAST_SEND',
        payload: { text: 'hello', targetProfileIds: ['p1'] },
      })) as { total: number; success: number; failure: number; results: Array<{ profileId: string; ok: boolean; error?: string }> };

      expect(res.failure).toBe(1);
      expect(res.results[0].error).toBe('権限外のURL');
    });

    it('スクリプト注入失敗時はエラーを返す', async () => {
      mockStorage['profiles'] = { p1: profile1 };
      (chromeMock.tabs.query as Mock).mockResolvedValue([
        { id: 1, url: 'https://chat1.example.com/room' },
      ]);
      (chromeMock.scripting.executeScript as Mock).mockRejectedValue(
        new Error('Cannot access tab'),
      );

      const res = (await sendMessage({
        action: 'BROADCAST_SEND',
        payload: { text: 'hello', targetProfileIds: ['p1'] },
      })) as { total: number; success: number; failure: number; results: Array<{ profileId: string; ok: boolean; error?: string }> };

      expect(res.failure).toBe(1);
      expect(res.results[0].error).toContain('スクリプト注入失敗');
    });

    it('メッセージ送信失敗時はエラーを返す', async () => {
      mockStorage['profiles'] = { p1: profile1 };
      (chromeMock.tabs.query as Mock).mockResolvedValue([
        { id: 1, url: 'https://chat1.example.com/room' },
      ]);
      (chromeMock.scripting.executeScript as Mock).mockResolvedValue(undefined);
      (chromeMock.tabs.sendMessage as Mock).mockRejectedValue(
        new Error('Tab closed'),
      );

      const res = (await sendMessage({
        action: 'BROADCAST_SEND',
        payload: { text: 'hello', targetProfileIds: ['p1'] },
      })) as { total: number; success: number; failure: number; results: Array<{ profileId: string; ok: boolean; error?: string }> };

      expect(res.failure).toBe(1);
      expect(res.results[0].error).toContain('メッセージ送信失敗');
    });
  });

  // =========================================================================
  // Side panel behavior
  // =========================================================================

  describe('Side panel', () => {
    it('setPanelBehavior が呼ばれる', () => {
      expect(chromeMock.sidePanel.setPanelBehavior).toHaveBeenCalledWith({
        openPanelOnActionClick: true,
      });
    });
  });

  // =========================================================================
  // Message handler registration
  // =========================================================================

  describe('Message handler registration', () => {
    it('onMessage.addListener が呼ばれる', () => {
      expect(chromeMock.runtime.onMessage.addListener).toHaveBeenCalled();
    });

    it('ハンドラは非同期応答のため true を返す（既知のアクション）', () => {
      const sendResponse = vi.fn();
      const result = messageHandler(
        { action: 'GET_PROFILES' },
        {},
        sendResponse,
      );
      expect(result).toBe(true);
    });
  });
});
