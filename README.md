# curafund-patient-app

Part of **CuraFund**. Mobile app for patients (React Native, Expo).

**Developer preview (testnet, not for patients):** https://curafund-patient-app.vercel.app. The real app runs on the phone; see the web build note below.

Patients (or relatives abroad) prepay a health plan in USDC that covers a set number of visits and services at partner clinics. At the clinic, the patient approves a visit and the clinic is paid from the plan straight away, without the patient carrying cash and without the clinic waiting weeks for reimbursement.

This app is the patient's side: see what the plan still covers, show a QR code to the clinic, approve or decline each claim, and send sponsors a link to add money (SEP-7).

```mermaid
flowchart LR
  patient([Patient]) --> app[curafund-patient-app]
  app -- lib/stellar.ts --> rpc[Stellar RPC testnet]
  rpc --> wallet[wallet contract]
  wallet -- get_plan --> registry[registry contract]
  app -- SEP-7 link --> sponsor([Sponsor's wallet])
  sponsor -- fund --> wallet
```

## Status

Latest release: [v0.1.0](https://github.com/curafund/curafund-patient-app/releases/tag/v0.1.0).

Milestone **M3 (patient app) done** against the testnet contracts:

- **Create my CuraFund account**: the key is made on the phone and kept behind its fingerprint, face or PIN; on testnet Friendbot funds the account.
- **Choose plan** and **My plan**: join a plan, then see the balance, the uses left this year per service, and claims waiting for you (they appear within 10 seconds).
- **My code**: a QR code of your address for the clinic to scan, at full screen brightness.
- **Review claim**: clinic, service, price and your balance after, with equal "Approve and pay" and "Decline" buttons.
- **Ask a sponsor**: a SEP-7 link and QR code that a relative or employer signs in their own Stellar wallet.
- **Withdraw** and **History**: move money back to your account; see money in and out by month.

Earlier: M0 set up the project, design ([`docs/DESIGN.md`](docs/DESIGN.md)), screen specification ([`docs/SCREENS.md`](docs/SCREENS.md)) and CI. See [`HANDOFF.md`](HANDOFF.md) for what comes next.

Testnet only. No real money moves.

## Quick start

You need Node.js 22 or newer, and [Expo Go](https://expo.dev/go) on a phone (or an Android emulator).

```bash
git clone https://github.com/curafund/curafund-patient-app.git
cd curafund-patient-app
npm ci
cp .env.example .env
npx expo start
```

Scan the QR code from the terminal with Expo Go, or press `w` to open the web build in a browser. `.env.example` already holds the testnet contract ids, the offered plan and the plan asset from `curafund-contracts/deployments/testnet.json`.

The web build is a testnet preview for development: it keeps the key in the browser's storage, so never use it with real money.

### Trying a visit on testnet

1. Open the app, tap **Create my CuraFund account**, then **Choose a plan** and join `basic`.
2. Fund the plan: **Ask a sponsor** makes a link for any Stellar wallet, or run `fund` from the contracts repo's `scripts/visit-testnet.sh` identities.
3. Show **My code** to the clinic web app (`curafund-clinic-web`) and let it request a consultation.
4. The claim appears on **My plan** within 10 seconds: open it and approve.

### Checks

The checks CI runs:

```bash
npm run lint
npm run typecheck
npm test
npx expo export --platform web
npx expo export --platform android --output-dir dist/android
```

`scripts/generate-bindings.sh REGISTRY_ID WALLET_ID` regenerates the typed contract clients in `lib/contracts/` after a contract upgrade (needs the Stellar CLI).

## Documents

| Document | What it holds |
| --- | --- |
| [`docs/SCREENS.md`](docs/SCREENS.md) | Screens, shared behaviour and contract error messages |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Design direction, palette with contrast, type, spacing, copy |
| [`docs/PRD.md`](docs/PRD.md) | What the product must do and for whom |
| [`docs/PROJECT_PLAN.md`](docs/PROJECT_PLAN.md) | The full project plan: every repo, milestones, starter issues |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | How this repo fits into CuraFund |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Dated decisions |
| [`docs/roadmap.md`](docs/roadmap.md) | What comes next, by open issue |
| [`docs/standards/`](docs/standards/) | Engineering standards shared by every CuraFund repo |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to pick an issue and open a pull request |
| [`AGENTS.md`](AGENTS.md) | Rules for anyone, human or agent, changing this repo |

## Other CuraFund repos

- [`curafund-contracts`](https://github.com/curafund/curafund-contracts) (Soroban smart contracts, Rust)
- [`curafund-clinic-web`](https://github.com/curafund/curafund-clinic-web) (web app for clinics, Next.js)

## Licence

[Apache-2.0](LICENSE).
