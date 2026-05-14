import { describe, it, expect } from "bun:test";
import { createFormEntry, getFormEntry } from "../src/form-store";

describe("form-store", () => {
  it("creates a form entry with a UUID formId", () => {
    const { formId, promise } = createFormEntry(
      { type: "object", properties: { name: { type: "string" } } },
      { title: "Test" }
    );

    expect(formId).toMatch(/^[0-9a-f-]{36}$/);
    expect(promise).toBeInstanceOf(Promise);

    const entry = getFormEntry(formId);
    expect(entry).toBeDefined();
    expect(entry?.uiOptions.title).toBe("Test");
  });

  it("resolves the promise on accept", async () => {
    const { formId, promise } = createFormEntry(
      { type: "object", properties: {} },
      {}
    );

    const entry = getFormEntry(formId);
    expect(entry).toBeDefined();

    entry!.resolve({ action: "accept", data: { name: "Alice" } });

    const result = await promise;
    expect(result.action).toBe("accept");
    expect(result.data).toEqual({ name: "Alice" });
  });

  it("times out after configured duration", async () => {
    const { promise } = createFormEntry(
      { type: "object", properties: {} },
      { timeout: 0.01 } // 10ms
    );

    const result = await promise;
    expect(result.action).toBe("cancel");
    expect(result.isError).toBe(true);
  });
});
