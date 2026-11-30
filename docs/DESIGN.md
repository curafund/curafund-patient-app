# Design: curafund-patient-app

Design direction and tokens for the patient app, following `docs/standards/08-ui-and-design.md`. Every colour, font size and spacing value in the code comes from `lib/theme.ts`; no component uses a literal colour.

## Subject and audience

- **Subject:** a family's prepaid care, carried in a phone: what the plan still covers, and a clear yes or no when a clinic asks to be paid.
- **Audience:** patients in Nigeria, Kenya, Ethiopia and similar places, of every age, on mid-range Android phones with slow or metered data, often reading English as a second language; and, indirectly, the relatives abroad who pay for the plan.
- **The one job of the main screen:** show "how much care is left" at a glance, and put a waiting claim in front of the patient before anything else.

## Direction: the family health card

The app looks like the cardboard health card families keep in a drawer, made warm and calm: cream shea paper, dark brown ink, CuraFund's scrub green for "approve and pay" (the same green clinics see, so both sides recognise the brand), turmeric for "waiting for you", clay for "declined" and errors. Amounts are large and set in the same monospace face as the clinic app's receipts, so the number the patient approves is visibly the number the clinic asked for.

Avoid: hospital blue, stethoscope and heartbeat icons, red crosses (a protected emblem), cartoon doctors, confetti on payment, anything that makes approving feel like a game.

## Palette

All text and interactive colours pass WCAG 2.2 AA (4.5:1) against both background colours in their theme; contrast was calculated on 2026-11-30.

| Token | Role | Light | Dark | Lowest contrast (light / dark) |
| --- | --- | --- | --- | --- |
| `shea` | screen background | `#FAF6EF` | `#17120E` | |
| `card` | cards, inputs | `#FFFFFF` | `#221B16` | |
| `line` | borders, dividers | `#E4DCCF` | `#3A3029` | decorative only |
| `ink` | body text, headings, amounts | `#231B15` | `#F2EBE3` | 15.7 / 14.4 |
| `muted` | secondary text, labels | `#5F5247` | `#BDAE9F` | 7.0 / 7.9 |
| `scrub` | approve, primary actions, paid | `#0D6B5B` | `#5CC4AF` | 6.0 / 8.1 |
| `turmeric` | waiting for you, testnet banner | `#8A5300` | `#F0B451` | 5.9 / 9.2 |
| `clay` | declined, errors | `#A8361F` | `#F4917C` | 6.1 / 7.4 |

Text on a `scrub` button is `card` in light mode (6.4:1) and `shea` in dark mode (8.8:1). Status always has its word as well as its colour.

## Type

| Family | Use |
| --- | --- |
| System sans (Roboto on Android, San Francisco on iOS) | everything except amounts; no download, best rendering of every script the phone supports, follows the system font size |
| IBM Plex Mono, bundled with the app in M3 (`expo-font`) | amounts, addresses, claim ids; until then the platform monospace |

Scale (dp, before the system font scale): 14 small, 16 body, 18 lead, 22 heading 2, 28 heading 1, 40 balance. Weights 400 and 600. Body line height 1.5 × size.

## Space and shape

- Spacing steps (dp): 4, 8, 12, 16, 24, 32, 48. Screen padding 16; 24 from 600 dp wide.
- Radius: 8 (inputs, chips), 12 (cards, buttons).
- Borders over shadows: cards have a 1 dp `line` border, no elevation.
- Touch targets at least 48 dp. The approve and decline buttons are equal in size and stacked full width.

## Motion

Only to confirm an outcome: the balance counts down to its new value in 300 ms after a claim is paid, using `react-native-reanimated` (M3). Nothing animates on launch; all motion is off when the phone's reduce-motion setting is on.

## Copy

- Plain and personal: "You have 4 of 6 consultations left this year", "Lekki Family Clinic asks for 5.00 USDC for a consultation", "Approve and pay 5.00 USDC", "Decline".
- Never "claim id", "invoke", "ledger", "XDR". The sponsor link is "Ask a sponsor to add money".
- Errors say what went wrong and what to do next (see `docs/SCREENS.md`, "Contract error messages").

## References

1. A paper family health card or immunisation booklet: one card, the essentials, nothing else.
2. M-Pesa's confirmation screens: the other party and the amount first, in large type, and one clear choice.
3. GOV.UK Design System: plain words, one thing per screen.
