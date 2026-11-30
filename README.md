# curafund-patient-app

Part of **CuraFund**. Mobile app for patients (React Native, Expo).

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

Milestone **M0 (bootstrap) done**: Expo SDK 58 project, design direction and tokens ([`docs/DESIGN.md`](docs/DESIGN.md)) with contrast tests, screen specification ([`docs/SCREENS.md`](docs/SCREENS.md)), exact money parsing and formatting, testnet-only network configuration, plain-language contract errors, the welcome screen, and CI.

Next is **M3**: wallet connection, plan, QR code, claim approval, balance and sponsor link against the testnet contracts, once `curafund-contracts` M1 is deployed. See [`HANDOFF.md`](HANDOFF.md).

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

Scan the QR code from the terminal with Expo Go, or press `w` to open the web build in a browser. The checks CI runs:

```bash
npm run lint
npm run typecheck
npm test
npx expo export --platform web
```

## Documents

| Document | What it holds |
| --- | --- |
| [`docs/SCREENS.md`](docs/SCREENS.md) | Screens, shared behaviour and contract error messages |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Design direction, palette with contrast, type, spacing, copy |
| [`docs/PRD.md`](docs/PRD.md) | What the product must do and for whom |
| [`docs/PROJECT_PLAN.md`](docs/PROJECT_PLAN.md) | The full project plan: every repo, milestones, starter issues |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | How this repo fits into CuraFund |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Dated decisions |
| [`docs/standards/`](docs/standards/) | Engineering standards shared by every CuraFund repo |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to pick an issue and open a pull request |
| [`AGENTS.md`](AGENTS.md) | Rules for anyone, human or agent, changing this repo |

## Other CuraFund repos

- [`curafund-contracts`](https://github.com/curafund/curafund-contracts) (Soroban smart contracts, Rust)
- [`curafund-clinic-web`](https://github.com/curafund/curafund-clinic-web) (web app for clinics, Next.js)

## Licence

[Apache-2.0](LICENSE).
