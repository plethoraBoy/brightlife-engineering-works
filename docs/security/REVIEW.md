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

### 1. Four high-severity advisories in the Firebase dependency chain (OPEN)

`npm audit --omit=dev` reports 4 high-severity issues, all propagating through
`@grpc/grpc-js` inside `@firebase/firestore` / `firebase`:

- `@grpc/grpc-js`: auth-context and error-message disclosure advisories.
- `@firebase/firestore`, `@firebase/firestore-compat`, `firebase`: depend on the above.

**Recommendation:** upgrade Firebase to a fixed major version in a dedicated
change (requires `npm audit fix --force`, i.e. a breaking upgrade) and re-run
the contact-form QA. Not applied in this pass to avoid breaking the working
form without re-verification.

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
