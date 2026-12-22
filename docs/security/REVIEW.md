# Security Review

Date: 2026-03-12

## Executed checks

| Check | Result |
|---|---|
| Tracked env/secret/credential files (`git ls-files`) | None found |
| Hardcoded secret scan across `src/**/*.ts(x)` | See finding 2 |
| `npm audit --omit=dev` | See finding 1 |
| External links in nav/footer | Use `noopener noreferrer` where `target="_blank"` |

## Findings

### 1. Firebase/gRPC advisories (RESOLVED via targeted override)

`npm audit --omit=dev` reported 4 high-severity issues propagating through
`@grpc/grpc-js` inside `@firebase/firestore` / `firebase`. The vulnerable
range is `@grpc/grpc-js <= 1.13.5` (installed was 1.9.16).

**Fix applied:** an npm `overrides` entry pins `@grpc/grpc-js` to `^1.14.7`
(latest 1.x, outside the vulnerable range) without a Firebase major upgrade.
Re-verified after the change:

- `npm audit --omit=dev` → **0 vulnerabilities**.
- `npm run lint`, `npx tsc --noEmit`, `npm run build` → pass.
- `npm run qa:web` → **Web QA passed** (contact form validation + submitted
  state still work; `docs/qa/qa-run-security-fix.log`).

### 2. Firebase web API key committed in `src/lib/firebase.ts` (LOW, by design public)

Firebase web API keys identify the project and are expected to be public;
access is controlled by Firestore security rules, not by hiding the key.
Still recommended hardening:

- Move config to `NEXT_PUBLIC_FIREBASE_*` environment variables.
- Verify Firestore rules restrict writes to the enquiry collection and
  disallow arbitrary reads.
- Enable App Check / reCAPTCHA on the enquiry path.

The key was left in place to avoid breaking the deployed form without the
environment variables being configured on Vercel first.

## Not performed

- Firestore rules review (requires Firebase console access).
- Dependency upgrade (deliberately deferred, see finding 1).
- Penetration testing.
