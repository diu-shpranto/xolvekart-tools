import { Resolver } from "node:dns/promises";

/**
 * Server-only MX lookup shared by /api/email-check and /api/mx-check.
 * Primary: system resolver. Fallback: DNS-over-HTTPS (domain name
 * only), for hosts where UDP DNS is blocked/refused.
 *
 * Returns records sorted by priority (lowest first), [] when the
 * domain has no mail server (incl. null MX / NXDOMAIN), or null when
 * the DNS check itself failed/timed out — callers must present null
 * as "unknown", never as "no MX".
 */

export interface MxRecord {
  host: string;
  priority: number;
}

const DNS_TIMEOUT_MS = 3_000;
const resolver = new Resolver({ timeout: DNS_TIMEOUT_MS, tries: 1 });

export async function lookupMxRecords(domain: string): Promise<MxRecord[] | null> {
  try {
    const records = await resolver.resolveMx(domain);
    return records
      .map((r) => ({
        host: r.exchange.replace(/\.$/, "").toLowerCase(),
        priority: r.priority,
      }))
      .filter((r) => r.host && r.host !== ".")
      .sort((a, b) => a.priority - b.priority);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    // ENOTFOUND: domain does not exist. ENODATA: exists, no MX records.
    if (code === "ENOTFOUND" || code === "ENODATA") return [];
    return lookupMxDoh(domain);
  }
}

async function lookupMxDoh(domain: string): Promise<MxRecord[] | null> {
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`,
      {
        headers: { accept: "application/dns-json" },
        signal: AbortSignal.timeout(DNS_TIMEOUT_MS),
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      Status?: number;
      Answer?: Array<{ type: number; data: string }>;
    };
    if (data.Status === 3) return []; // NXDOMAIN
    if (data.Status !== 0) return null;
    const records = (data.Answer ?? [])
      .filter((a) => a.type === 15)
      .map((a) => {
        const [priority, host] = a.data.trim().split(/\s+/);
        return {
          priority: Number(priority) || 0,
          host: (host ?? "").replace(/\.$/, "").toLowerCase(),
        };
      })
      .filter((r) => r.host && r.host !== ".");
    return records.sort((a, b) => a.priority - b.priority);
  } catch {
    return null;
  }
}

/** Hostnames only, for the email checker. Same null/[] contract. */
export async function lookupMxHosts(domain: string): Promise<string[] | null> {
  const records = await lookupMxRecords(domain);
  return records === null ? null : records.map((r) => r.host);
}
