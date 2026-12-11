import { describe, expect, it } from "vitest";
import { safeError } from "./logger";

describe("safeError", () => {
  it("drops SQL parameters, which can hold document text", () => {
    const cause = Object.assign(new Error("duplicate key value violates unique constraint"), {
      code: "23505",
    });
    const err = Object.assign(
      new Error('Failed query: insert into "chunk" ...\nparams: The secret clause says X'),
      {
        name: "DrizzleQueryError",
        query: 'insert into "chunk" ...',
        params: ["The secret clause says X"],
        cause,
      },
    );
    const out = safeError(err);
    expect(JSON.stringify(out)).not.toContain("secret clause");
    expect(out).toMatchObject({ type: "DrizzleQueryError", code: "23505", message: cause.message });
  });

  it("keeps ordinary error messages", () => {
    expect(safeError(new Error("R2 timeout")).message).toBe("R2 timeout");
  });
});
