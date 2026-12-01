# curafund-patient-app specification

The public surface of this repo: its screens, who uses them, what each shows and does, and the behaviour every screen shares. Change this file first, in its own commit, then the code, then the tests.

The **M** column says which milestone builds each screen. Contract functions, errors and events are defined in [`curafund-contracts/SPEC.md`](https://github.com/curafund/curafund-contracts/blob/main/SPEC.md); this app never invents a price, a status or an error that the contracts do not have.

## Privacy rule

No medical information on chain. A visit claim carries only: plan id, clinic address, service code from the plan's price list, amount, and a hash of the clinic's off-chain receipt.

This app adds: it asks for no name, phone number or health detail. The patient is their Stellar address. The app stores nothing about visits on the phone beyond what it reads from the chain.

## Users

- **Patient**, on a mid-range Android phone, often on a slow or metered connection, sometimes reading in a second language.
- **Sponsor** (a relative abroad or an employer) does not use this app: they receive a funding link from the patient and sign it in their own Stellar wallet.

## Screens

| Screen | What it shows and does | Contract calls | M |
| --- | --- | --- | --- |
| Welcome | What CuraFund does for a patient and their family, in three steps. M0 shows this with an example claim; M3 adds "Create my CuraFund account" (see "Patient key" below). | | M0, M3 |
| Choose plan | Plans the patient can join, each with its price list and yearly limits. "Join Family Basic" calls `enroll`. | `registry.get_plan`, `wallet.enroll` | M3 |
| My plan (home) | Balance in large type ("42.50 USDC"), the plan's name, and for each service the uses left this year ("Consultation: 4 of 6 left"). A pending claim appears at the top as a card that opens Review claim. | `wallet.account`, `wallet.balance`, `wallet.usage`, `claim_requested` events for the patient | M3 |
| My code | A full-screen QR code of the patient's Stellar address for the clinic to scan, with the address written below in groups of four characters. Screen brightness raised while it is open. | | M3 |
| Review claim | Clinic (name hash matched to a published clinic list when available, otherwise the shortened address), service, price, and "Your balance after: 37.50 USDC". Two equal buttons: "Approve and pay 5.00 USDC" and "Decline". | `wallet.claim`, `wallet.approve_claim`, `wallet.reject_claim` | M3 |
| Ask a sponsor | The patient enters the sponsor's Stellar address and an amount; the app builds the `fund` transaction for that sponsor and shares it as a SEP-7 link and QR code ("web+stellar:tx?..."), valid for 24 hours. | `wallet.fund` (built and simulated, signed by the sponsor elsewhere) | M3 |
| Withdraw | Move money from the plan back to the patient's own wallet, with the amount and the balance after. | `wallet.withdraw` | M3 |
| History | Funding received, claims paid and declined, withdrawals, newest first, grouped by month (the monthly spending report). | `funded`, `claim_paid`, `claim_rejected`, `withdrawn` events | M3 |

## How M3 fills in the screens

- **Patient key.** "Create my CuraFund account" makes a new Stellar key on the phone. The secret key never leaves the phone: it is kept in the phone's secure storage (`expo-secure-store`), and reading it to sign asks for the phone's fingerprint, face or PIN. The app shows only the public address. On testnet the new account gets its starting XLM for network fees from Friendbot. The web build is a testnet preview for development and keeps the key in the browser's storage; it is never offered to patients.
- **Signing.** The patient's own key signs `enroll`, `approve_claim`, `reject_claim` and `withdraw`. Nothing is signed without a tap on a button that names the action, and approving names the amount.
- **Plans offered** on Choose plan are the plan ids in `EXPO_PUBLIC_PLAN_IDS` (comma separated), each read with `registry.get_plan`. The registry has no list function, and plan events only reach back about 7 days.
- **Service names** come from `messages/en.json` (`services`) when the code is known, and the code itself otherwise. Uses left are `max_per_year - usage(patient, service, year)` for the current UTC year, as the wallet counts them.
- **Pending claims** on My plan are the patient's `claim_requested` events whose `wallet.claim` status is still Pending. My plan re-reads them every 10 seconds while it is open, so a claim appears while the patient stands at the desk.
- **My code** shows the patient's address as a QR code holding the address and nothing else: exactly what the clinic app reads.
- **Ask a sponsor** builds `fund(sponsor, patient, amount)` with the sponsor's account as the transaction source and a 24-hour time limit, simulates it, and shares `web+stellar:tx?xdr=…&network_passphrase=…&msg=…` (SEP-7). The link stops working if the sponsor's account sends another transaction first; the patient then makes a new one.
- **History** reads `funded` and `withdrawn` events for the patient, the patient's `claim_requested` events, and the wallet's `claim_paid` and `claim_rejected` events for those claim ids. Like the clinic app it reaches back about 7 days, the RPC's event history.

## Shared behaviour

- **Money** is a `bigint` in the asset's smallest unit (7 decimals) from the contract to the screen, formatted by `lib/format.ts`, never through floating point. Every amount shows its asset code. Typed amounts (sponsor request, withdraw) are parsed by `parseAmount` and refused when they have more than 7 decimals.
- **Transactions** go through `lib/stellar.ts` only and show four states: preparing, waiting for the wallet signature, submitted, confirmed (or failed, with the contract error in plain language).
- **Approving is deliberate.** The approve button names the amount, and nothing is approved by a single tap on a notification. Approve and decline are the same size so neither is the easy default.
- **Contract errors** are translated by `lib/errors.ts` into one plain sentence and a next step, using `messages/en.json`.
- **Paused wallet:** when `wallet.is_paused()` is true, a banner says payments to clinics are on hold; declining claims and withdrawing still work.
- **Network:** testnet only until the mainnet milestone; a banner on every screen says so. Settings come from `EXPO_PUBLIC_*` variables in `.env.example`.
- **Layout and access:** works from 360 px wide, light and dark mode follow the phone, text scales with the system font size, every control has an accessibility label, touch targets at least 48 dp.
- **Text** lives in `messages/en.json`.

## Contract error messages

| Contract | Code | Name | What the patient sees |
| --- | --- | --- | --- |
| wallet | 1 | `PlanNotFound` | This plan is no longer offered. Choose another plan. |
| wallet | 2 | `AlreadyEnrolled` | You already have a CuraFund plan. |
| wallet | 3 | `NotEnrolled` | You do not have a CuraFund plan yet. Choose a plan first. |
| wallet | 4 | `InvalidAmount` | Enter an amount greater than zero. |
| wallet | 5 | `NotClinic` | This clinic is no longer a CuraFund partner, so it cannot be paid. Decline the claim. |
| wallet | 8 | `ClaimNotFound` | This claim could not be found. Ask the clinic to send it again. |
| wallet | 9 | `NotPending` | You have already approved or declined this claim. |
| wallet | 10 | `InsufficientBalance` | Your plan balance is too low. Ask a sponsor to add money, then approve again. |
| wallet | 11 | `NotClaimPatient` | This claim is for another patient. Decline it and tell the clinic. |
| wallet | 12 | `Paused` | CuraFund has paused payments to clinics for now. You can still decline claims and withdraw. |
| wallet | 13 | `Overflow` | The amount is too large. Enter a smaller amount. |
| wallet | other | | Something went wrong (error N). Try again; if it keeps happening, contact CuraFund. |
