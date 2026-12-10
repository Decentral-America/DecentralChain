import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { secureStorage, useSecureStorage } from '../secureStorage';

/**
 * Browser-like Storage: stored keys are own enumerable properties, which
 * clear()/getKeys() rely on. The Node >= 25 fallback in test/setup.ts is not.
 */
const browserStorage = (): Storage => {
  const store = {} as Record<string, string>;
  const method = (name: string, value: unknown) => Object.defineProperty(store, name, { value });
  method('getItem', (k: string) => store[k] ?? null);
  method('setItem', (k: string, v: string) => {
    store[k] = String(v);
  });
  method('removeItem', (k: string) => {
    delete store[k];
  });
  return store as unknown as Storage;
};

beforeEach(() => {
  vi.stubGlobal('localStorage', browserStorage());
  vi.stubGlobal('sessionStorage', browserStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('secureStorage', () => {
  it('refuses to encrypt without a session key', async () => {
    await expect(secureStorage.setItem('seed', 'abc', 'seed')).rejects.toThrow('No encryption key');
    expect(Object.keys(localStorage)).toEqual([]);
  });

  it('round-trips encrypted values and never stores the plaintext', async () => {
    secureStorage.setEncryptionKey('correct horse');
    await secureStorage.setItem('seed', 'very secret words', 'seed');
    expect(localStorage.getItem('__secure_seed')).not.toContain('secret');
    await expect(secureStorage.getItem('seed')).resolves.toBe('very secret words');
  });

  it('returns null with the wrong key or after the key is cleared', async () => {
    secureStorage.setEncryptionKey('one');
    await secureStorage.setItem('k', 'v');
    secureStorage.setEncryptionKey('two');
    await expect(secureStorage.getItem('k')).resolves.toBeNull();
    secureStorage.clearEncryptionKey();
    await expect(secureStorage.getItem('k')).resolves.toBeNull();
  });

  it('handles unencrypted items and key management, leaving foreign keys alone', async () => {
    localStorage.setItem('other', '1');
    await secureStorage.setItem('a', { n: 1 }, 'custom', false);
    await secureStorage.setItem('b', 2, 'custom', false);
    await expect(secureStorage.getItem('a')).resolves.toEqual({ n: 1 });
    await expect(secureStorage.getItem('missing')).resolves.toBeNull();
    expect(secureStorage.getKeys().sort()).toEqual(['a', 'b']);
    expect(secureStorage.hasItem('a')).toBe(true);
    secureStorage.removeItem('a');
    expect(secureStorage.hasItem('a')).toBe(false);
    secureStorage.clear();
    expect(secureStorage.getKeys()).toEqual([]);
    expect(localStorage.getItem('other')).toBe('1');
  });

  it('useSecureStorage reads, writes and removes', async () => {
    secureStorage.setEncryptionKey('hook');
    await secureStorage.setItem('h', 'first');
    const { result } = renderHook(() => useSecureStorage<string>('h'));
    await waitFor(() => expect(result.current[0]).toBe('first'));
    await act(() => result.current[1]('second'));
    expect(result.current[0]).toBe('second');
    act(() => result.current[2]());
    expect(result.current[0]).toBeNull();
  });
});
