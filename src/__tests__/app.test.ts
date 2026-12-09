import { describe, expect, it } from "vitest";
import { applyDelta, createCounter, undoCounter } from "../store";
import { getInitials, hashPassword } from "../auth";

describe("Counter domain logic", () => {
  it("increments and tracks peak value and history", () => {
    const c = createCounter("Test", 0);
    const res = applyDelta(c, 5, "Ajout", "12:00:00");
    expect(res.changed).toBe(true);
    expect(c.value).toBe(5);
    expect(c.peakValue).toBe(5);
    expect(c.totalActions).toBe(1);
    expect(c.history).toHaveLength(1);
  });

  it("clamps at 0 when allowNegative is false", () => {
    const c = createCounter("Test", 2);
    const res = applyDelta(c, -5, "Retrait", "12:00:01");
    expect(res.actualDelta).toBe(-2);
    expect(c.value).toBe(0);
  });

  it("allows negative values when allowNegative is true", () => {
    const c = createCounter("Test", 0);
    c.allowNegative = true;
    applyDelta(c, -3, "Retrait", "12:00:02");
    expect(c.value).toBe(-3);
  });

  it("detects when a goal is reached", () => {
    const c = createCounter("Goal", 8);
    c.goal = 10;
    const res = applyDelta(c, 3, "Ajout", "12:00:03");
    expect(res.goalJustReached).toBe(true);
  });

  it("undoes the last action cleanly", () => {
    const c = createCounter("Undo", 0);
    applyDelta(c, 4, "Ajout", "12:00:04");
    const delta = undoCounter(c, "12:00:05");
    expect(delta).toBe(-4);
    expect(c.value).toBe(0);
  });
});

describe("Auth utilities", () => {
  it("produces consistent salted SHA-256 hashes", async () => {
    const h1 = await hashPassword("secret123", "salt_a");
    const h2 = await hashPassword("secret123", "salt_a");
    const h3 = await hashPassword("secret123", "salt_b");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1.length).toBeGreaterThanOrEqual(8);
  });

  it("extracts uppercase initials", () => {
    expect(getInitials("audrey")).toBe("AU");
    expect(getInitials("  ")).toBe("?");
  });
});
