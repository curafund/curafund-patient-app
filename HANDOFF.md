# Handoff

The state of this repo for whoever works on it next, human or agent. Rewrite this file at the end of every working session; do not append a diary. Keep it under one screen.

Last updated: 2026-11-30 (M0 bootstrap)

## Status

Current milestone: M0 bootstrap done on branch `m0-bootstrap`; M3 (this repo's next milestone) waits for `curafund-contracts` M1 to be deployed on testnet.
Local checks pass: lint, typecheck, 28 tests, `npx expo export --platform web`. `npm audit --omit=dev --audit-level=high` passes (3 moderate findings in Expo's build tooling via minimatch; no fix without a breaking downgrade).

## Done in the last session

- `docs/SCREENS.md` (screens and milestones, shared behaviour, error table) and `docs/DESIGN.md` (contrast calculated; enforced by `test/theme.test.ts`).
- `lib/format.ts`, `lib/stellar.ts`, `lib/errors.ts`, `lib/theme.ts`, welcome screen with an example claim.
- Web build screenshots at 400 px and 1280 px in light and dark mode: no horizontal overflow.
- CI, LICENSE, CODE_OF_CONDUCT, README, ARCHITECTURE, DECISIONS, CHANGELOG.

## In progress

- Nothing.

## Next step

Decide how the patient signs (open question below) and record it in `docs/DECISIONS.md`; then, once the contracts' M1 is deployed, build My plan and Review claim from `docs/SCREENS.md` with their tests, one screen per batch.

## Open questions

- **Patient key custody.** Stellar Wallets Kit is web only. Options for M3: WalletConnect to a mobile Stellar wallet (LOBSTR supports it), a key generated on the phone and kept in `expo-secure-store` with biometric unlock, or SEP-7 hand-off to another wallet app for each signature. This is a product and security decision for the owner.
- `withdraw` lets a patient move sponsor money back out; the PRD says sponsors want money to go to care. Kept as the contract specifies; raise it in M4's threat model.

## Things that will bite you

- Expo inlines `EXPO_PUBLIC_*` variables only where the code reads `process.env.EXPO_PUBLIC_NAME` literally. Pass them to `readNetworkConfig` one by one, never as `process.env`.
- Startup time on a 2 GB Android phone (the performance budget) was not measured: there is no device here. Measure it in M3.
- The app icons in `assets/` are Expo's template icons; replace them with CuraFund's before any store build.

## Do not change without asking

- The palette values in `lib/theme.ts` and `docs/DESIGN.md` (the contrast test will fail anyway).
- The repo and organization names (checked as free on 2026-11-28).
