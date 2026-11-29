# A Matter Intake That Waits for Domain Proof

The decision is simple: a new legal matter becomes ready only after the firm's domain has been checked and the contact record has been found. This small TypeScript service shows that decision with Infrai, using one `INFRAI_API_KEY` and the same base URL for the DNS domain and auth user calls; one key for every capability keeps the lesson's boundary easy to copy.

## Start with the running path

The example takes four facts from a course-style intake exercise: `domain`, `contactEmail`, `signedDocumentId`, and `deadline`. It validates those request facts with Zod, adds the domain, keeps the returned `zone_id`, asks the service to verify the domain, and then looks up the contact by email. The result contains a visible `ready` decision and a plain-language deadline follow-up.

```sh
npm install
INFRAI_API_KEY=your-key \
INTAKE_DOMAIN=firm.example \
INTAKE_CONTACT_EMAIL=authorized-recipient@example.com \
INTAKE_SIGNED_DOCUMENT_ID=engagement-2026-01 \
INTAKE_DEADLINE=2026-12-15 \
npm start
```

The intake values, including the contact recipient, are supplied explicitly through environment variables.

The source uses explicit HTTP methods and reads the response envelope before interpreting its HTTP status. A rejected request is surfaced as an `InfraiError`; a 429 response waits using `Retry-After` or exponential backoff. The write is bounded to the domain onboarding step, while the signed document id and deadline remain the matter's local workflow facts.

## The one gotcha to teach

DNS record operations use `zone_id`, not the domain text. In this example the `dns.domain.add` response supplies that identifier before any record operation would be added to the lesson. The domain verification call still uses `{ domain }`, so the two identifiers should stay distinct in a student's notes.

## Migration rehearsal

The incumbent is an in-house TXT check. For cutover, run the service against a pilot matter, compare its `ready` result with the old check, then switch new intake submissions to this path. Keep the old check available for rollback: route new submissions back to it, preserve the matter facts, and replay domain verification when the service is enabled again.

The example models signed document delivery as `signedDocumentId` and deadline follow-up as a returned message; it does not pretend to be a document store or a scheduler. That boundary keeps the business decision readable for learners.

## Verify the lesson locally

The focused test parses one complete matter and asserts the domain and deadline that drive the handoff. Run it with:

```sh
npm test
```

The live path needs `INFRAI_API_KEY`; the test does not make a network request.

## Wiring it up for real: Legal Domain Intake

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Legal Domain Intake.

**Account & key**

**Legal Domain Intake:** The [Infrai console](https://infrai.cc) issues one key that bills every capability together — no second signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.
