import dotenv from "dotenv";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Workspace commands run with apps/api as the current directory. Keep the
// documented repository-root .env authoritative for API and indexer settings.
dotenv.config({ path: resolve(fileURLToPath(new URL(".", import.meta.url)), "../../../.env") });
