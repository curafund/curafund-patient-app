import { describe, expect, it } from "vitest";
import { balanceAfter, currentUtcYear, serviceName, serviceUses } from "@/lib/plan";

describe("serviceName", () => {
  it("names known codes and shows unknown ones as they are", () => {
    expect(serviceName("consult")).toBe("General consultation");
    expect(serviceName("xray")).toBe("xray");
  });
});

describe("serviceUses", () => {
  it("counts the uses left this year, never below zero", () => {
    const uses = serviceUses(
      [
        { code: "consult", price: 50_000_000n, maxPerYear: 6 },
        { code: "xray", price: 90_000_000n, maxPerYear: 1 },
      ],
      new Map([
        ["consult", 2],
        ["xray", 4],
      ]),
    );
    expect(uses.map((use) => [use.name, use.used, use.remaining])).toEqual([
      ["General consultation", 2, 4],
      ["xray", 4, 0],
    ]);
  });
});

describe("currentUtcYear", () => {
  it("uses the UTC year", () => {
    expect(currentUtcYear(new Date("2026-12-31T23:30:00-05:00"))).toBe(2027);
  });
});

describe("balanceAfter", () => {
  it("subtracts, or says the balance is too low", () => {
    expect(balanceAfter(425_000_000n, 50_000_000n)).toBe(375_000_000n);
    expect(balanceAfter(50_000_000n, 50_000_000n)).toBe(0n);
    expect(balanceAfter(40_000_000n, 50_000_000n)).toBeNull();
  });
});
