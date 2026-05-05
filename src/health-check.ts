import { promises as dns } from "node:dns";
import type { DnsRecord } from "./types.js";

export type HealthStatus = "healthy" | "unhealthy" | "unknown";

export async function checkRecordHealth(
  record: DnsRecord
): Promise<HealthStatus> {
  try {
    switch (record.type) {
      case "A":
      case "AAAA":
        // For A/AAAA, check if the name resolves
        await dns.resolve(record.name);
        return "healthy";

      case "CNAME":
        // Check if the CNAME target resolves
        await dns.resolve(record.content);
        return "healthy";

      case "MX":
        // Check if the mail server resolves
        await dns.resolve(record.content);
        return "healthy";

      case "SRV":
        // Check if SRV target resolves
        const srvTarget = record.content.split(" ").pop();
        if (srvTarget && srvTarget !== ".") {
          await dns.resolve(srvTarget);
          return "healthy";
        }
        return "unknown";

      case "TXT":
      case "NS":
      case "CAA":
        // These don't have resolvable targets in the same way
        return "unknown";

      default:
        return "unknown";
    }
  } catch {
    return "unhealthy";
  }
}

export async function checkAllRecordsHealth(
  records: DnsRecord[],
  onProgress?: (current: number, total: number) => void
): Promise<Map<string, HealthStatus>> {
  const healthMap = new Map<string, HealthStatus>();
  const batchSize = 10;

  for (let i = 0; i < records.length; i += batchSize) {
    const batch = records.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map((record) => checkRecordHealth(record))
    );

    for (let j = 0; j < batch.length; j++) {
      const record = batch[j]!;
      const result = results[j]!;
      healthMap.set(
        record.id,
        result.status === "fulfilled" ? result.value : "unknown"
      );
    }

    onProgress?.(Math.min(i + batchSize, records.length), records.length);
  }

  return healthMap;
}
