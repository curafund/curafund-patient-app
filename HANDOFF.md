# Handoff

The state of this repo for whoever works on it next, human or agent. Rewrite this file at the end of every working session; do not append a diary. Keep it under one screen.

Last updated: 2026-12-01 (M4 Wave-ready)

## Status

Current milestone: M4 Wave-ready done on branch `m4-wave-ready`; M0 and M3 merged into `main`.
Open issues: 8 here (#3 to #10), 25 across CuraFund, each with editable files, testable acceptance criteria and a `complexity:` label.
App unchanged since M3: 65 tests, web and Android bundles; every screen verified on testnet in headless Edge, not yet on a real phone.

## Done in the last session

- Issue standard and task form updated from Drips' "Creating Meaningful Issues" guide (Trivial, Medium and High complexity; what a pull request must include).
- `SECURITY.md` links to the shared threat model.
- The issues above, created on GitHub with `complexity: trivial | medium | high` labels.

## In progress

- Nothing.

## Next step

Run the app on a real Android phone with Expo Go: create an account and check the fingerprint or PIN prompt, scan My code with the clinic web app, approve. Then apply to Stellar Wave with the organization: one maintainer reachable during the wave week, issues reviewed within 24 hours, merged only with green CI and every acceptance criterion met (`docs/standards/05-waves-and-issues.md`).

## Open questions

- Key recovery before mainnet: a lost phone loses the key (backup phrase or a sponsor-held recovery signer). For M4's threat model.
- Decided 2026-12-01: `withdraw` gets an admin-set monthly cap (curafund-contracts#14, then #12 here); the web build stays a developer preview with a warning (#13).
- Mainnet accounts cannot use Friendbot; they need sponsored reserves.

## Things that will bite you

- Expo inlines `EXPO_PUBLIC_*` variables only where the code reads `process.env.EXPO_PUBLIC_NAME` literally.
- `tsconfig.json`'s `exclude` replaces Expo's; keep `dist` in it or `tsc` reads the web export and overflows its stack.
- The token contract's error codes overlap the wallet's (10 and 13); see `docs/DECISIONS.md` before changing error messages.
- Node 24 on a slow network gives up connecting after about 250 ms per address family; for live scripts set `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=3000`.
- The app icons in `assets/` are still Expo's template icons.

## Do not change without asking

- The palette values in `lib/theme.ts` and `docs/DESIGN.md` (the contrast test will fail anyway).
- The repo and organization names.
