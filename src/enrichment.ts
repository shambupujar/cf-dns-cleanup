import type { DnsRecord, EnrichedDnsRecord } from "./types.js";
import type { HealthStatus } from "./health-check.js";

export function enrichRecords(
  records: DnsRecord[],
  queryMap: Map<string, number>,
  healthMap: Map<string, HealthStatus>
): EnrichedDnsRecord[] {
  return records.map((record) => ({
    ...record,
    queryCount30d: queryMap.get(record.name) ?? null,
    healthStatus: healthMap.get(record.id) ?? "unknown",
  }));
}

export function sortByQueryCount(records: EnrichedDnsRecord[]): EnrichedDnsRecord[] {
  return [...records].sort((a, b) => {
    // null (no data) comes first, then ascending
    const aCount = a.queryCount30d ?? -1;
    const bCount = b.queryCount30d ?? -1;
    return aCount - bCount;
  });
}
