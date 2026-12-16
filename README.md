# HRInvoice — NDC Dealer Portal

HRInvoice is a dealer-authenticated invoice generator connected to the existing NDC Server and MongoDB.

## Production rollout order

1. Deploy the matching `minatonamikaze1763/ndcserver` main branch and verify MongoDB initialization. Startup creates indexes for `dealers`, `hrinvoice_sessions`, and `hrinvoice_drafts`.
2. In the existing superuser console at `https://server.nextdimensioncustoms.in/panel`, sign in as a superuser, open **HRInvoice Dealers**, create each dealer's account and registered details, and assign a password (at least 12 characters).
3. Publish the HRInvoice frontend on an HTTPS origin permitted by the existing NDC Server origin policy. The frontend contacts `https://server.nextdimensioncustoms.in`.
4. Verify a successful login and document export with a test dealership before enabling general dealer use. Check petrol and EV Form 22 individually, signature/branding, login expiry, logout, account disabling, and draft isolation between two accounts.

### Important hosting constraint

The old direct `file://` launch may be rejected by production CORS because browsers send opaque/null origins for local files. The new login requires an approved HTTP(S) origin. Do **not** disable Chrome security or widen global CORS as a workaround. Use an already approved HTTPS host, or explicitly review and authorize a separate targeted CORS change.

### Account security

- No dealer self-registration route. Dealer credentials and registered business identity are edited only through superuser-protected APIs.
- Dealer sessions are stored as hashed bearer tokens and expire 24 hours after authentication; disabled accounts and password resets invalidate active sessions.
- Invoice drafts are scoped by the authenticated dealer ID in MongoDB; previous local drafts are retained for recovery but are never loaded into a different dealer account.
- The browser refreshes authenticated dealer identity immediately before ZIP export.

### Security and production limitations

The current Invoice and Form 22 PDFs are still rendered in the browser. Even though the app uses authenticated server-provided dealer details, browser-generated documents are **not cryptographically tamper-proof**. Server-side generation or signing is required before treating them as authoritative, tamper-resistant documents.

Code syntax and mocked authentication tests are not live deployment, MongoDB, or browser-export verification. Keep a working rollback commit and test on the production hosting origin before onboarding dealerships.

### Rollback

The last HRInvoice branch head before dealer-login migration was `afdc9a089b1f6297a713a0a2bd74fcdc05a754e2`. Restore this version only as part of a coordinated rollback of the dealer authentication rollout, and evaluate the security impact of re-enabling unauthenticated generation.
