# Handoff

The state of this repo for whoever works on it next, human or agent. Rewrite this file at the end of every working session; do not append a diary. Keep it under one screen.

Last updated: 2026-12-01 (M3 patient app)

## Status

Current milestone: M3 patient app done on branch `m3-patient-flow`; M0 merged into `main`.
Local checks pass: lint, typecheck, 65 tests, `expo export` for web and for Android (Hermes, 1,380 modules). `npm audit --omit=dev --audit-level=high` passes (the same 3 moderate findings in Expo's build tooling as M0).
Verified on testnet: the lib layer end to end with live keys (enroll, sponsor link signed outside the app, approve, decline, NotPending, NotClaimPatient, trustline, withdraw); every screen in headless Edge on the web build at 360 and 1280 px, light and dark, with no errors or overflow. Claims 13 (approved) and 14 (declined) came from the browser runs. The clinic app's QR decoder reads My code back to the exact address.
Not verified: a real phone. There is no device or emulator here, so secure-store prompts, brightness and the share sheet ran only through their web fallbacks; the Android bundle compiles but was not run.

## Done in the last session

- Key on the phone (owner's decision), the patient's transactions, event history, sponsor link, all eight screens, Android bundling in CI.
- README, CHANGELOG, ARCHITECTURE (data flow), five decisions.

## In progress

- Nothing.

## Next step

Open and merge the M3 pull request, then run the app on a real Android phone with Expo Go: create an account (check the fingerprint/PIN prompt), scan My code with the clinic web app, approve. Then M4 (Wave-ready: 20+ issues, THREAT_MODEL.md).

## Open questions

- Key recovery before mainnet: a lost phone loses the key (backup phrase or a sponsor-held recovery signer). For M4's threat model.
- `withdraw` lets a patient move sponsor money back out; the PRD says sponsors want money to go to care.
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
