const configuredOrigin = process.env.WEB_ORIGIN ?? "http://localhost:5173";

function configuredWebOrigins() {
  const origins = new Set([configuredOrigin]);
  try {
    const configured = new URL(configuredOrigin);
    if (configured.protocol === "http:" && ["localhost", "127.0.0.1"].includes(configured.hostname)) {
      // Vite may move to its next port when the default port is already occupied.
      for (const port of ["5173", "5174"]) origins.add(`${configured.protocol}//${configured.hostname}:${port}`);
    }
  } catch {
    // Invalid deployment configuration remains rejected by the exact-origin checks.
  }
  return [...origins];
}

export const allowedWebOrigins = configuredWebOrigins();
export const isAllowedWebOrigin = (origin: string) => allowedWebOrigins.includes(origin);
