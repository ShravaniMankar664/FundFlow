import { describe, expect, it } from "vitest";
import { canonicalizeJson } from "@fundflow/shared";

describe("canonical campaign metadata JSON", () => {
  it("sorts nested object keys while preserving array order", () => {
    expect(canonicalizeJson({ z: 1, a: { y: true, x: "text" }, milestones: [{ b: 2, a: 1 }] }))
      .toBe('{"a":{"x":"text","y":true},"milestones":[{"a":1,"b":2}],"z":1}');
  });

  it("rejects values JSON cannot represent safely", () => {
    expect(() => canonicalizeJson({ amount: Number.NaN })).toThrow("finite");
    expect(() => canonicalizeJson({ missing: undefined })).toThrow("JSON-compatible");
  });
});
