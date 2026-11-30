# Architecture: curafund-patient-app

How this repo fits into CuraFund and how it is built inside. Update it in the same pull request as any change that adds a component, a dependency between repos, or a trust boundary.

## The project as a whole

```mermaid
flowchart LR
  subgraph phones[Patients and sponsors]
    app[curafund-patient-app<br/>this repo]:::this
  end
  subgraph clinics[Partner clinics]
    web[curafund-clinic-web<br/>Next.js]
  end
  subgraph stellar[Stellar testnet]
    registry[registry contract]
    wallet[wallet contract]
    usdc[(USDC Stellar Asset Contract)]
  end
  contracts[curafund-contracts] -. builds and deploys .-> registry & wallet
  app -- enroll, approve or reject, withdraw, SEP-7 funding link --> wallet
  web -- request_claim, read claims and events --> wallet
  wallet -- is_clinic, get_plan --> registry
  wallet -- transfer --> usdc
  classDef this stroke-width:3px
```

Both front ends talk to Stellar RPC directly through their own `lib/stellar.ts` with bindings generated from the deployed contracts; there is no CuraFund backend in v1. Wallet keys stay in the user's wallet (Freighter and others through Stellar Wallets Kit on the web).

| Repo | What it is |
| --- | --- |
| [`curafund-contracts`](https://github.com/curafund/curafund-contracts) | Soroban smart contracts (Rust) |
| [`curafund-clinic-web`](https://github.com/curafund/curafund-clinic-web) | Web front end (Next.js, TypeScript) |
| [`curafund-patient-app`](https://github.com/curafund/curafund-patient-app) | Mobile app (React Native, Expo) |

This repo: **curafund-patient-app** (Mobile app (React Native, Expo)).

## Inside this repo

| Component | Path | Responsibility |
| --- | --- | --- |
| Entry and screens | `index.ts`, `App.tsx` | the welcome screen at M0; M3 adds the screens in `docs/SCREENS.md` with a navigator |
| Network | `lib/stellar.ts` | the only module that talks to Stellar: validated testnet configuration and contract ids; M3 adds wallet signing, bindings, transactions and the SEP-7 link |
| Formatting | `lib/format.ts` | exact `bigint` amounts, amount parsing, grouped and short addresses |
| Errors | `lib/errors.ts` | contract error codes to plain-language messages |
| Tokens | `lib/theme.ts` | palette (with contrast tests), type, spacing, radius from `docs/DESIGN.md` |
| Text | `messages/en.json` | every string shown to users |

## Data flow

Filled in at M1: step by step for the main flow, naming which component does each step.

## Trust boundaries

| Boundary | What crosses it | How it is checked |
| --- | --- | --- |
| User wallet to contract | signed invocation | `require_auth` on the acting address |
| Patient's wallet to app | signatures for enroll, approve, reject, withdraw | M3 decides how the patient's key is held (see `HANDOFF.md`); the app never sends a key anywhere |
| App to sponsor | a SEP-7 link with an unsigned `fund` transaction | the sponsor's own wallet shows and signs it; the contract takes the sponsor's `require_auth` |
| Clinic to patient | a claim waiting for approval | the price comes from the plan in the contract; the patient sees clinic, service and amount before approving |
| Environment to app | network settings and contract ids | `readNetworkConfig` refuses anything but testnet, non-https RPC and malformed contract ids |

## State

| Where | What is stored | Who can change it |
| --- | --- | --- |
| Phone | nothing at M0; from M3 only what wallet signing needs (see `HANDOFF.md`) | the patient |
| Chain | plan account, balance, claims, usage (see `curafund-contracts/SPEC.md`) | contracts only |

The app has no server: it reads the contracts and their events directly.

## External dependencies

| Dependency | Used for | What happens if it is down |
| --- | --- | --- |
| Stellar RPC (testnet) | reads, simulation, submission | the app shows the last balance it read with its time, and approving waits until the network is back |
| Expo | build tooling, Expo Go for development | development only; a built app does not call Expo services |

## Deployment

Testnet only until the mainnet milestone. Contract ids are recorded in `deployments/testnet.json` in the contracts repo.
