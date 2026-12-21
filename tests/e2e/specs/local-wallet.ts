import type { Page } from "@playwright/test";

/** EIP-1193 shim for Hardhat's unlocked local accounts; it uses no private key. */
export async function connectLocalWallet(page: Page) {
  await page.addInitScript(() => {
    const rpc = "http://127.0.0.1:8545";
    let nextId = 1;
    let selectedAccount = 0;
    let forcedChainId: string | null = null;
    const listeners = new Map<string, Set<(...args: unknown[]) => void>>();
    async function rpcRequest(method: string, params: unknown[] = []) {
      const response = await fetch(rpc, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: nextId++, method, params }),
      });
      const result = await response.json();
      if (result.error) throw new Error(result.error.message);
      if (method === "eth_chainId" && forcedChainId) return forcedChainId;
      return result.result;
    }
    const provider = {
      isMetaMask: true,
      request: async ({ method, params }: { method: string; params?: unknown[] }) => {
        if (method === "eth_requestAccounts" || method === "eth_accounts") {
          const accounts = await rpcRequest("eth_accounts") as string[];
          return [accounts[selectedAccount] ?? accounts[0]];
        }
        if (method === "wallet_switchEthereumChain") {
          forcedChainId = "0x7a69";
          for (const callback of listeners.get("chainChanged") ?? []) callback(forcedChainId);
          return null;
        }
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
    Object.defineProperty(window, "__fundflowSetAccount", { configurable: true, value: async (index: number) => {
      selectedAccount = index;
      const accounts = await rpcRequest("eth_accounts") as string[];
      for (const callback of listeners.get("accountsChanged") ?? []) callback([accounts[index] ?? accounts[0]]);
    } });
    Object.defineProperty(window, "__fundflowSetChain", { configurable: true, value: (chainId: string) => {
      forcedChainId = chainId;
      for (const callback of listeners.get("chainChanged") ?? []) callback(chainId);
    } });
  });
}

export async function selectLocalAccount(page: Page, index: number) {
  await page.evaluate(async (accountIndex) => {
    const setAccount = (window as Window & { __fundflowSetAccount: (value: number) => Promise<void> }).__fundflowSetAccount;
    await setAccount(accountIndex);
  }, index);
}

export async function selectLocalChain(page: Page, chainId: string) {
  await page.evaluate((nextChain) => {
    const setChain = (window as Window & { __fundflowSetChain: (value: string) => void }).__fundflowSetChain;
    setChain(nextChain);
  }, chainId);
}
