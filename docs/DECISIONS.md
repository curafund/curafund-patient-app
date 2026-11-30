# Decisions

Architecture and product decisions for this repo, newest first. Add an entry whenever a choice is made that the PRD, SPEC or standards do not already settle. Never edit an old entry; if a decision changes, add a new entry that supersedes it.

## 2026-11-30: The patient's key lives on the phone

- Status: accepted (chosen by the project owner)
- Context: the patient signs claim approvals, so whoever holds the key controls the plan money. Stellar Wallets Kit is web only.
- Options: a key made on the phone and kept in secure storage behind the phone's lock; WalletConnect to a mobile wallet such as LOBSTR; a SEP-7 hand-off to another wallet app for each signature.
- Decision: the app creates the key on the phone and keeps it in `expo-secure-store`, which asks for the phone's fingerprint, face or PIN before the key is read. On testnet the account is funded by Friendbot.
- Reason: patients need no second app and no crypto knowledge; it works on a mid-range Android phone; there is no external WalletConnect account to run.
- Consequences: a lost or reset phone loses access to the key, so a recovery path (a backup phrase or a sponsor-held recovery signer) is required before mainnet; it is an open question for M4's threat model. Mainnet accounts cannot be funded by Friendbot and will need sponsored reserves. The web build stores the key in the browser and is a testnet preview only.

## 2026-11-30: The sponsor link is built for one sponsor

- Status: accepted
- Context: the PRD asks for a SEP-7 funding link, but funding is a contract call, `fund(sponsor, patient, amount)`, that the sponsor must sign. A plain SEP-7 `pay` to the wallet contract would not credit the patient, and a `tx` link needs the sponsor's address in the transaction and its authorization entries.
- Options: a generic link anyone can open (needs a web page that builds the transaction, and no such repo is planned); a SEP-7 `tx` link built for a sponsor address the patient enters.
- Decision: the patient enters the sponsor's Stellar address and an amount; the app builds and simulates the `fund` transaction with the sponsor as source and shares it as a SEP-7 `tx` link and QR, valid for 24 hours.
- Reason: works with existing SEP-7 wallets and needs no extra service.
- Consequences: the link stops working if the sponsor's account sends another transaction first (its sequence number changes) or after 24 hours; the screen says so and can make a new link. A generic link page is a candidate issue.

## 2026-11-30: No backend; the app reads the chain directly

- Status: accepted
- Context: the template `.env.example` had `EXPO_PUBLIC_API_URL`, but the project plan lists no service repo.
- Decision: no backend in v1; balances, claims and the monthly history come from contract views and `getEvents`.
- Reason: nothing about patients is stored anywhere but the chain.
- Consequences: history older than the RPC's event retention needs an indexer later. `EXPO_PUBLIC_API_URL` was replaced with the two contract id variables.

## 2026-11-30: Expo SDK 58, Vitest for library tests, web target for CI

- Status: accepted
- Context: the standards name Expo and Vitest but no versions, and the repo's checks have no build step.
- Decision: Expo SDK 58 (React Native 0.88, React 19.3) from the official blank TypeScript template; Vitest 5.1.2 for the plain TypeScript modules in `lib/`; `react-native-web` and `react-dom` so CI can bundle the app with `expo export --platform web` and screenshots can be taken in a browser.
- Reason: the newest stable SDK; Vitest matches the other TypeScript repos; a web bundle catches import and asset errors without a native toolchain.
- Consequences: component tests for screens (M3) need `jest-expo` or React Native Testing Library, to be chosen then and recorded here.

## 2026-11-30: Visual identity

- Status: accepted
- Decision: "family health card": shea background, brown ink, CuraFund scrub green (shared with the clinic app) for approve, turmeric for waiting, clay for declined; system sans with a monospace for amounts. Details and contrast numbers in `docs/DESIGN.md`, and `test/theme.test.ts` fails if a colour drops below WCAG AA.
- Reason: warm and personal for patients, while both apps share the green that means "pay".

## 2026-11-30: Licence and security contact

- Status: accepted
- Decision: Apache-2.0; vulnerability reports through GitHub private vulnerability reporting.
- Consequences: private vulnerability reporting must be switched on in the repository settings.

## 2026-11-28: Project and repo names

- Status: accepted
- Context: The first names proposed were already used on GitHub.
- Options: keep the original names; choose new names that are free.
- Decision: `curafund` for the organization and `curafund-patient-app` for this repo.
- Reason: on 2026-11-28 no GitHub account, organization or repo used the name, and no Stellar Wave repo did.
- Consequences: re-check right before creating the organization; names can be taken at any time.
