import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

// Hardhat artifacts are the ABI source of truth; this script only copies them
// into the shared workspace so the API and browser use the same interface.
const workspaceRoot = resolve(import.meta.dirname, "../..");
const outputDir = resolve(workspaceRoot, "packages/contract-interface/src/generated");
await mkdir(outputDir, { recursive: true });

async function artifact(relativePath) {
  return JSON.parse(await readFile(resolve(workspaceRoot, relativePath), "utf8"));
}

const factory = await artifact("contracts/artifacts/contracts/CampaignFactory.sol/CampaignFactory.json");
const escrow = await artifact("contracts/artifacts/contracts/FundFlowEscrow.sol/FundFlowEscrow.json");
const generated = `// Generated from Hardhat artifacts. Do not edit by hand.\n` +
  `export const campaignFactoryAbi = ${JSON.stringify(factory.abi, null, 2)} as const;\n\n` +
  `export const fundFlowEscrowAbi = ${JSON.stringify(escrow.abi, null, 2)} as const;\n`;
await writeFile(resolve(outputDir, "abis.ts"), generated);
console.log("Exported factory and escrow ABI from compiled Hardhat artifacts.");
