import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app";

describe("GET /health", () => {
  it("reports status and which services are configured, without secrets", async () => {
    const res = await request(createApp()).get("/health");
    expect([200, 503]).toContain(res.status);
    expect(res.body.services).toBeDefined();
    expect(JSON.stringify(res.body)).not.toMatch(/sk-|postgres(ql)?:\/\//);
  });

  it("answers Render's health check without reporting on the database", async () => {
    const res = await request(createApp()).get("/ping");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("returns the standard error shape for unknown routes", async () => {
    const res = await request(createApp()).get("/nope");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("not_found");
  });
});
