# Handoff

The state of this repo for whoever works on it next, human or agent. Rewrite this file at the end of every working session; do not append a diary. Keep it under one screen.

Last updated: 2026-12-07

## Status

Owner account: OlyraCreations (`294754306+OlyraCreations@users.noreply.github.com`). Every commit uses this identity, with no AI co-author lines, and merges are done locally (`docs/standards/11-wave-launch.md`, Part A).

Current milestone: M0, M3, M4 and the owner decisions merged into `main`. M3 is verified on a real phone.
Open issues: 10 here (#3 to #13), 29 across CuraFund, each with editable files, testable acceptance criteria and a `complexity:` label.
App unchanged since M3: 65 tests, web and Android bundles.

## Done in the last session

- 2026-12-07 native design audit (Impeccable): labels, roles, touch targets and tokens all pass. Fixed: scroll content now clears the bottom safe-area inset and the iOS keyboard (`components/ui.tsx`, `screens/Welcome.tsx`). Not yet checked on a real phone; the web preview shows no change because its inset is 0.
- Real-phone run on 2026-12-04, Android with Expo Go, testnet: the account was created with the phone's fingerprint or PIN prompt, joined `basic`, My code showed the QR code and raised the brightness; a sponsor funded 20 USDC, claim 15 (consult, 5 USDC) was approved with the lock prompt and paid on chain, History showed both, and a 1 USDC withdrawal added the trustline and arrived. No layout or error problems seen.
- Ask a sponsor on the phone: entering the sponsor's address and an amount opened the phone's share menu with the SEP-7 link and showed its QR code.

## In progress

- Nothing.

## Next step

Repo upkeep, spread out so the history grows steadily: security checks (Dependabot, dependency review, ClamAV scan) were added on 2026-12-17. Week of 2026-12-21: add a release workflow and tag `v0.1.0` (branch `chore/release-workflow`). Week of 2026-12-28: add `roadmap.md` (branch `docs/roadmap`). The release branch is prepared locally; before tagging, rename `## [Unreleased]` in CHANGELOG.md to `## [0.1.0] - <date>`, because the release workflow takes its notes from that section. The roadmap is written that week from the open issues.

Next: launch. Run Part B of `docs/standards/11-wave-launch.md` across the three CuraFund repos, in order, without waiting to be asked. Known gaps on 2026-12-04:

1. **B1 done** on 2026-12-06: the rewritten history (backups in `wave-orgs/curafund/history-backup-2026-12-04/`) was force-pushed by the owner; GitHub's contributors list shows only OlyraCreations on all four repos.
2. **B2 done** on 2026-12-04: every merged branch deleted locally and on GitHub; `git ls-remote --heads origin` lists only `main`.
3. **B4 done** on 2026-12-07: clinic web live at https://curafund-clinic-web.vercel.app and the patient web build at https://curafund-patient-app.vercel.app, both on the owner's Vercel team `olyracreations`, linked from the READMEs. Deploy from the CLI with `npx vercel deploy --prod --scope olyracreations`: Vercel could not connect to the `curafund` GitHub org, so pushes do not deploy. The patient build copies `.env.example` (public testnet values) at build time. Owner decision 2026-12-07: the patient web preview stays live without the per-screen warning until a contributor does patient-app#13.
4. **B6.** `curafund-contracts` has no `docs/THREAT_MODEL.md` yet; write it and link its open problems to issues.
5. **B5, B7, B8.** Check the live sites, metadata and CI, then run the drips-wave-readiness skill on every repo until each is READY.
6. **B11 and B12.** Write `wave-orgs/curafund/drips-application-answers.txt`; the owner (OlyraCreations) then applies.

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
