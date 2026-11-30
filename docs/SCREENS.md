# curafund-patient-app specification

The public surface of this repo. Change this file first, in its own commit, then the code, then the tests. Never renumber an error code or change an event's fields after a version is tagged.

Seeded from the CuraFund project plan on 2026-11-28. Milestone M0 expands it with the exact types, storage keys and error codes; later milestones keep it in step with the code.

## Privacy rule

No medical information on chain. A visit claim carries only: plan id, clinic address, service code from the plan's price list, amount, and a hash of the clinic's off-chain receipt.

## Front ends

- **`curafund-clinic-web`** (Next.js): clinic sign-in with its wallet; new visit (scan the patient's QR code, choose services); claims list with status; daily settlement report.
- **`curafund-patient-app`** (Expo): show my QR code; approve or reject a pending claim with a clear summary; balance and usage per service; share a funding link with sponsors (SEP-7).
