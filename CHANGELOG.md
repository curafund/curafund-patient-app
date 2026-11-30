# Changelog

All notable changes to this repo are recorded here. The format follows Keep a Changelog.

## [Unreleased]

### Added

- M0 bootstrap: Expo SDK 58 project (React Native 0.88, TypeScript, ESLint, Vitest), with a web target for CI bundling.
- `docs/SCREENS.md` (screens with milestones, shared behaviour, contract error messages) and `docs/DESIGN.md` (family health card direction, palette checked for WCAG AA contrast, type, spacing, copy).
- `lib/format.ts` (exact amounts, amount parsing, grouped and short addresses), `lib/stellar.ts` (testnet-only network and contract id configuration), `lib/errors.ts` (wallet error codes in plain language), `lib/theme.ts` (tokens), with 28 tests including a contrast check of every palette pair.
- Welcome screen with an example claim, in light and dark mode.
- CI: lint, typecheck, tests, web bundle, `npm audit` and a gitleaks secret scan, with every action pinned to a commit SHA.
- Apache-2.0 licence and Contributor Covenant code of conduct.
