import test from "node:test";
import assert from "node:assert/strict";
import { intakeRequest, proveDomainOwnership } from "./domain-ownership.ts";

test("a matter has the four facts needed before the handoff is ready", () => {
  const parsed = intakeRequest.parse({
    domain: "firm.example",
    contactEmail: "counsel@example.com",
    signedDocumentId: "engagement-2026-01",
    deadline: "2026-12-15"
  });
  assert.equal(parsed.domain, "firm.example");
  assert.equal(parsed.deadline, "2026-12-15");
});

test("domain proof requires explicit verification, including when live state is pending", async () => {
  for (const data of [{ state: "active" }, { state: "verified" }, { state: "pending" }, {}, { verified: false }, { verified: true }]) {
    const fetcher = async (url: string) => Response.json({
      ok: true,
      data: url.endsWith("/add") ? { zone_id: "test-zone" } : data
    });
    const result = await proveDomainOwnership("firm.example", "test-key", fetcher);
    assert.deepEqual(result, { zoneId: "test-zone", verified: "state" in data && data.state === "active" });
  }
});
