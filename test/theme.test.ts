import { describe, expect, it } from "vitest";
import { paletteFor, palettes } from "@/lib/theme";

// WCAG 2.2 relative luminance and contrast ratio.
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe("palettes", () => {
  for (const [name, p] of Object.entries(palettes)) {
    it(`${name}: every text colour passes WCAG AA on both backgrounds`, () => {
      for (const fg of [p.ink, p.muted, p.scrub, p.turmeric, p.clay]) {
        for (const bg of [p.shea, p.card]) {
          expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it(`${name}: button text passes WCAG AA on scrub`, () => {
      expect(contrast(p.onScrub, p.scrub)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("follows the phone's scheme and defaults to light", () => {
    expect(paletteFor("dark")).toBe(palettes.dark);
    expect(paletteFor("light")).toBe(palettes.light);
    expect(paletteFor(null)).toBe(palettes.light);
    expect(paletteFor(undefined)).toBe(palettes.light);
  });
});
