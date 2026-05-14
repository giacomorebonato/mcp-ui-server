import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { startHTTPServer, stopHTTPServer, setSPAHtml, getServerPort } from "../src/server";
import { createFormEntry } from "../src/form-store";

describe("http-server", () => {
  beforeAll(() => {
    setSPAHtml("<html><body>SPA</body></html>");
  });

  afterAll(() => {
    stopHTTPServer();
  });

  it("starts on a random port", () => {
    const port = startHTTPServer();
    expect(port).toBeGreaterThan(0);
    expect(getServerPort()).toBe(port);
  });

  it("serves the SPA HTML", async () => {
    const port = getServerPort();
    const res = await fetch(`http://127.0.0.1:${port}/test-form-id`);
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("SPA");
  });

  it("returns 404 for unknown paths", async () => {
    const port = getServerPort();
    const res = await fetch(`http://127.0.0.1:${port}/api/unknown`);
    expect(res.status).toBe(404);
  });

  it("returns 410 for expired forms", async () => {
    const port = getServerPort();
    const res = await fetch(`http://127.0.0.1:${port}/api/form/nonexistent-id`);
    expect(res.status).toBe(410);
  });

  it("accepts form submission and resolves entry", async () => {
    const port = getServerPort();
    const schema = {
      type: "object",
      properties: { name: { type: "string" } },
      required: ["name"],
    };

    const { formId, promise } = createFormEntry(schema, {});

    const res = await fetch(`http://127.0.0.1:${port}/api/form/${formId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: { name: "Alice" } }),
    });

    expect(res.status).toBe(200);

    const result = await promise;
    expect(result.action).toBe("accept");
    expect(result.data).toEqual({ name: "Alice" });
  });
});
