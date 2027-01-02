# Changelog

All notable changes to this repo are recorded here. The format follows Keep a Changelog.

## [Unreleased]

## [0.1.0] - 2027-01-02

### Security

- `ws` and `ua-parser-js` are updated to patched versions in the lock file, which clears the remaining high-severity advisories.
- axios, css-what and domutils are held at patched versions (overrides) and node-forge is updated, which clears the high-severity advisories in the production dependencies.

### Added

- M3 verified on a real Android phone with Expo Go on testnet: account creation behind the phone's lock, enrolment, My code, approving a claim, History and withdrawing.

- Decision: the web build stays a developer preview with a warning on every screen (T7); issues #12 (withdraw cap) and #13 (preview warning).

- M4 Wave-ready:
  - `SECURITY.md` points to the shared threat model in `curafund-contracts`.
  - 8 issues (#3 to #10) written from the threat model, the project plan's starter issues and recorded gaps, each with files, acceptance criteria and a complexity label (25 across the three repos).
  - The issue standard and task form follow Drips' guide for maintainers: Trivial, Medium and High complexity, and what a pull request must include.

- M3 patient app, against the testnet contracts:
  - The patient's key made on the phone and kept in `expo-secure-store` behind the phone's lock; Friendbot funding on testnet.
  - Choose plan, My plan (balance, uses left, waiting claims refreshed every 10 seconds), My code (QR at full brightness), Review claim (approve or decline), Ask a sponsor (SEP-7 link and QR), Withdraw (with the USDC trustline) and History (by month, with totals).
  - Transactions with four states and plain-language errors, including the token contract's errors on sponsor links and withdrawals.
  - Typed contract clients generated from testnet (`scripts/generate-bindings.sh`).
  - CI bundles the Android app with Hermes as well as the web build.
  - 65 tests (from 28).

### Fixed

- Type checking no longer reads the web export in `dist/`.

### Added in M0

- M0 bootstrap: Expo SDK 58 project (React Native 0.88, TypeScript, ESLint, Vitest), with a web target for CI bundling.
- `docs/SCREENS.md` (screens with milestones, shared behaviour, contract error messages) and `docs/DESIGN.md` (family health card direction, palette checked for WCAG AA contrast, type, spacing, copy).
- `lib/format.ts` (exact amounts, amount parsing, grouped and short addresses), `lib/stellar.ts` (testnet-only network and contract id configuration), `lib/errors.ts` (wallet error codes in plain language), `lib/theme.ts` (tokens), with 28 tests including a contrast check of every palette pair.
- Welcome screen with an example claim, in light and dark mode.
- CI: lint, typecheck, tests, web bundle, `npm audit` and a gitleaks secret scan, with every action pinned to a commit SHA.
- Apache-2.0 licence and Contributor Covenant code of conduct.
