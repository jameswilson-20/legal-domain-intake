import { z } from "zod";

const BASE_URL = "https://api.infrai.cc/v1";

export type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string }; metadata?: unknown };

export class InfraiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

export type IntakeRequest = {
  domain: string;
  contactEmail: string;
  signedDocumentId: string;
  deadline: string;
};

export const intakeRequest = z.object({
  domain: z.string().min(1),
  contactEmail: z.string().email(),
  signedDocumentId: z.string().min(1),
  deadline: z.string().date()
}) as unknown as z.ZodType<IntakeRequest>;

async function request<T>(key: string, path: string, method: string, body: unknown, fetcher: Fetcher = fetch): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetcher(`${BASE_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    const envelope = await response.json() as Envelope<T>;
    if (envelope.ok) return envelope.data as T;
    if (response.status === 429 && attempt < 2) {
      const retryAfter = Number(response.headers.get("retry-after") ?? "0");
      const delay = retryAfter > 0 ? retryAfter * 1000 : 100 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }
    const error = envelope.error ?? { code: "REQUEST_REJECTED", message: "Request rejected" };
    throw new InfraiError(error.code ?? "REQUEST_REJECTED", error.message ?? "Request rejected", response.status);
  }
  throw new Error("Request retry limit reached");
}

export async function proveDomainOwnership(domain: string, key: string, fetcher?: Fetcher): Promise<{ zoneId: string; verified: boolean }> {
  const added = await request<{ zone_id: string }>(key, "/dns/domain/add", "POST", { domain }, fetcher);
  const verified = await request<{ state?: string }>(key, "/dns/domain/verify", "POST", { domain }, fetcher);
  return { zoneId: added.zone_id, verified: verified.state === "active" };
}

// The same key and base URL serve the domain and auth capability groups: infrai.dns.domain.add.
export { BASE_URL };
