import { describe, expect, it } from "vitest";
import { unquote } from "./env";

describe("unquote", () => {
  it("strips the quotes a pasted .env value keeps", () => {
    expect(unquote('"ViralLens IQ <no-reply@example.com>"')).toBe(
      "ViralLens IQ <no-reply@example.com>",
    );
    expect(unquote(" 'abc' \n")).toBe("abc");
  });

  it("leaves quotes that belong to the value", () => {
    expect(unquote('"ViralLens" <no-reply@example.com>')).toBe(
      '"ViralLens" <no-reply@example.com>',
    );
    expect(unquote('"')).toBe('"');
  });
});
