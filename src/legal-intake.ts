import { intakeRequest, proveDomainOwnership, InfraiError } from "./domain-ownership.ts";

type User = { user_id: string; email: string; name?: string };

async function findUser(key: string, email: string): Promise<User> {
  const response = await fetch("https://api.infrai.cc/v1/auth/user/get_by_email?email=" + encodeURIComponent(email), {
    method: "GET",
    headers: { Authorization: `Bearer ${key}` }
  });
  const envelope = await response.json() as { ok: boolean; data?: User; error?: { code?: string; message?: string } };
  if (!envelope.ok) throw new InfraiError(envelope.error?.code ?? "REQUEST_REJECTED", envelope.error?.message ?? "Request rejected", response.status);
  return envelope.data as User;
}

export async function prepareMatter(input: unknown, key: string): Promise<{
  status: "ready" | "waiting-for-domain";
  matter: { domain: string; contactEmail: string; signedDocumentId: string; deadline: string };
  owner: User;
  zoneId: string;
  followUp: string;
}> {
  const matter = intakeRequest.parse(input);
  const ownership = await proveDomainOwnership(matter.domain, key);
  const owner = await findUser(key, matter.contactEmail);
  return {
    status: ownership.verified ? "ready" : "waiting-for-domain",
    matter,
    owner,
    zoneId: ownership.zoneId,
    followUp: `Follow up on ${matter.deadline} for signed document ${matter.signedDocumentId}`
  };
}

if (process.argv[1]?.endsWith("legal-intake.ts")) {
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("Set INFRAI_API_KEY before running the example");
  const required = (name: string): string => {
    const value = process.env[name];
    if (!value) throw new Error(`Set ${name} before running the example`);
    return value;
  };
  const input = {
    domain: required("INTAKE_DOMAIN"),
    contactEmail: required("INTAKE_CONTACT_EMAIL"),
    signedDocumentId: required("INTAKE_SIGNED_DOCUMENT_ID"),
    deadline: required("INTAKE_DEADLINE")
  };
  prepareMatter(input, key).then((result) => console.log(JSON.stringify(result, null, 2)));
}
