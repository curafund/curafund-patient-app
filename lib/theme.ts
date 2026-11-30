/**
 * Design tokens from docs/DESIGN.md. Components take colours, sizes and
 * spacing from here only. Changing a colour means re-running the contrast
 * check recorded in docs/DESIGN.md.
 */

export interface Palette {
  shea: string;
  card: string;
  line: string;
  ink: string;
  muted: string;
  scrub: string;
  onScrub: string;
  turmeric: string;
  clay: string;
}

export const palettes: Readonly<Record<"light" | "dark", Palette>> = {
  light: {
    shea: "#FAF6EF",
    card: "#FFFFFF",
    line: "#E4DCCF",
    ink: "#231B15",
    muted: "#5F5247",
    scrub: "#0D6B5B",
    onScrub: "#FFFFFF",
    turmeric: "#8A5300",
    clay: "#A8361F",
  },
  dark: {
    shea: "#17120E",
    card: "#221B16",
    line: "#3A3029",
    ink: "#F2EBE3",
    muted: "#BDAE9F",
    scrub: "#5CC4AF",
    onScrub: "#17120E",
    turmeric: "#F0B451",
    clay: "#F4917C",
  },
};

/** The palette for the phone's colour scheme; anything unknown is light. */
export function paletteFor(scheme: string | null | undefined): Palette {
  return scheme === "dark" ? palettes.dark : palettes.light;
}

/** Font sizes in dp before the system font scale. */
export const fontSize = { small: 14, body: 16, lead: 18, h2: 22, h1: 28, balance: 40 } as const;

/** Spacing steps in dp. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { control: 8, card: 12 } as const;

/** Smallest touch target in dp. */
export const minTouch = 48;
