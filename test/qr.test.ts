import { describe, expect, it } from "vitest";
import { qrShape } from "@/lib/qr";

const PATIENT = "GA32L3VJ6VEFCKAWIA5L6OTNXX7YB6QVNQQOAYCR232YHXN6OWFN7AKE";

describe("qrShape", () => {
  const shape = qrShape(PATIENT);

  it("fits a 56-character address in a version 4 code (33 modules)", () => {
    expect(shape.size).toBe(33);
  });

  it("draws one square per dark module, starting with the top-left finder pattern", () => {
    expect(shape.path.match(/M/g)).toHaveLength(shape.dark);
    expect(shape.path.startsWith("M0 0h1v1h-1zM1 0h1v1h-1z")).toBe(true);
    expect(shape.dark).toBeGreaterThan(shape.size * shape.size * 0.3);
    expect(shape.dark).toBeLessThan(shape.size * shape.size * 0.7);
  });

  it("differs for different addresses", () => {
    expect(qrShape("GCB3OXXCA7ZO3DWCOBGJNILSBQFBHOPTULH7VUO7N4QIYLZWCKHX2EDB").path).not.toBe(shape.path);
  });

  it("uses fewer modules at level L for a long sponsor link", () => {
    const link = `web+stellar:tx?xdr=${"A".repeat(1500)}`;
    expect(qrShape(link, "L").size).toBeLessThan(qrShape(link, "M").size);
  });
});
