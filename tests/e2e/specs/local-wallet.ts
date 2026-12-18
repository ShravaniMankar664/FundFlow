import type { Page } from "@playwright/test";

/** EIP-1193 shim for Hardhat's unlocked local accounts; it uses no private key. */
export async function connectLocalWallet(page: Page) {
  await page.addInitScript(() => {
    const rpc = "http://127.0.0.1:8545";
    let nextId = 1;
    const listeners = new Map<string, Set<(...args: unknown[]) => void>>();
    async function rpcRequest(method: string, params: unknown[] = []) {
      const response = await fetch(rpc, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: nextId++, method, params }),
      });
      const result = await response.json();
      if (result.error) throw new Error(result.error.message);
      return result.result;
    }
    const provider = {
      isMetaMask: true,
      request: async ({ method, params }: { method: string; params?: unknown[] }) => {
        if (method === "eth_requestAccounts") return rpcRequest("eth_accounts");
        if (method === "wallet_switchEthereumChain") return null;
        if (method === "wallet_requestPermissions") return [{ parentCapability: "eth_accounts" }];
        if (method === "wallet_getPermissions") return [];
        return rpcRequest(method, params ?? []);
      },
      on: (event: string, listener: (...args: unknown[]) => void) => {
        const callbacks = listeners.get(event) ?? new Set();
        callbacks.add(listener);
        listeners.set(event, callbacks);
      },
      removeListener: (event: string, listener: (...args: unknown[]) => void) => listeners.get(event)?.delete(listener),
    };
    Object.defineProperty(window, "ethereum", { configurable: true, value: provider });
  });
}
