import { afterEach, describe, expect, it } from "vitest";
import { createDatabase } from "./db.js";

describe("SQLite wei projection", () => {
  const db = createDatabase(":memory:");
  afterEach(async () => { await db.$disconnect(); });

  it("round-trips wei amounts as exact decimal strings", async () => {
    const exactWei = "123456789012345678901234567890123456789";
    await db.$executeRawUnsafe("CREATE TABLE WeiCheck (amount TEXT NOT NULL)");
    await db.$executeRaw`INSERT INTO WeiCheck (amount) VALUES (${exactWei})`;
    const rows = await db.$queryRaw<Array<{ amount: string }>>`SELECT amount FROM WeiCheck`;
    expect(rows[0].amount).toBe(exactWei);
  });
});
