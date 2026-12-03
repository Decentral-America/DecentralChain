import { createContext, useContext } from 'react';

/**
 * CSP nonce for the current SSR response (ECO-124). Provided by entry.server.tsx;
 * undefined on the client, where the browser has already executed the tagged scripts.
 */
export const NonceContext = createContext<string | undefined>(undefined);

export function useNonce(): string | undefined {
  return useContext(NonceContext);
}
