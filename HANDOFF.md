# Handoff

The state of this repo for whoever works on it next, human or agent. Rewrite this file at the end of every working session; do not append a diary. Keep it under one screen.

Last updated: 2026-12-04 (real-phone run)

## Status

Current milestone: M0, M3, M4 and the owner decisions merged into `main`. M3 is verified on a real phone.
Open issues: 10 here (#3 to #13), 29 across CuraFund, each with editable files, testable acceptance criteria and a `complexity:` label.
App unchanged since M3: 65 tests, web and Android bundles.

## Done in the last session

- Real-phone run on 2026-12-04, Android with Expo Go, testnet: the account was created with the phone's fingerprint or PIN prompt, joined `basic`, My code showed the QR code and raised the brightness; a sponsor funded 20 USDC, claim 15 (consult, 5 USDC) was approved with the lock prompt and paid on chain, History showed both, and a 1 USDC withdrawal added the trustline and arrived. No layout or error problems seen.
- Ask a sponsor on the phone: entering the sponsor's address and an amount opened the phone's share menu with the SEP-7 link and showed its QR code.

## In progress

- Nothing.

## Next step

Apply to Stellar Wave with the organization: one maintainer reachable during the wave week, issues reviewed within 24 hours, merged only with green CI and every acceptance criterion met (`docs/standards/05-waves-and-issues.md`).

## Open questions

- Key recovery before mainnet: a lost phone loses the key (backup phrase or a sponsor-held recovery signer). Deferred with address rotation (T11) to the mainnet milestone.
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
