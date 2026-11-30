import { describe, expect, it } from "vitest";
import { contractErrorCode, walletErrorMessage } from "@/lib/errors";

describe("walletErrorMessage", () => {
  it("explains the errors a patient's own actions can cause", () => {
    expect(walletErrorMessage(9)).toMatch(/already approved or declined/);
    expect(walletErrorMessage(10)).toMatch(/Ask a sponsor to add money/);
    expect(walletErrorMessage(11)).toMatch(/another patient/);
    expect(walletErrorMessage(12)).toMatch(/still decline claims and withdraw/);
  });

  it("covers every code in the SCREENS.md table", () => {
    for (const code of [1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13]) {
      expect(walletErrorMessage(code)).not.toMatch(/Something went wrong/);
    }
  });

  it("falls back with the code for errors a patient cannot cause", () => {
    expect(walletErrorMessage(6)).toBe(
      "Something went wrong (error 6). Try again; if it keeps happening, contact CuraFund.",
    );
    expect(walletErrorMessage(14)).toMatch(/error 14/);
    expect(walletErrorMessage(-1)).toMatch(/error -1/);
  });
});

describe("contractErrorCode", () => {
  it("reads the code from a Soroban contract error", () => {
    expect(contractErrorCode("HostError: Error(Contract, #10)")).toBe(10);
  });

  it("returns null for other failures", () => {
    expect(contractErrorCode("HostError: Error(Auth, InvalidAction)")).toBeNull();
  });
});
