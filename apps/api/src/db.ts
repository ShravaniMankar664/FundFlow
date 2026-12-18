import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "./generated/prisma/client.js";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../");

/** Prisma CLI resolves SQLite paths from the repository schema; use that same base at runtime. */
function databaseUrl() {
  const configured = process.env.DATABASE_URL ?? "file:./apps/api/fundflow.db";
  if (!configured.startsWith("file:./")) return configured;
  return `file:${resolve(projectRoot, configured.slice("file:".length))}`;
}

/** Shared Prisma connection for the API. Amounts stay decimal strings in SQLite. */
export function createDatabase(url = databaseUrl()) {
  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

export const database = createDatabase();
