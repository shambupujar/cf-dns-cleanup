import { writeFileSync } from "node:fs";
import type { EnrichedDnsRecord } from "./types.js";

const CSV_HEADERS = [
  "type",
  "name",
  "content",
  "proxied",
  "ttl",
  "created_date",
  "query_count_30d",
  "health_status",
  "comment",
];

function escapeCsvField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function recordToCsvRow(record: EnrichedDnsRecord): string {
  const fields = [
    record.type,
    record.name,
    record.content,
    record.proxied ? "yes" : "no",
    record.ttl === 1 ? "auto" : String(record.ttl),
    record.created_on.split("T")[0] ?? "",
    record.queryCount30d === null ? "" : String(record.queryCount30d),
    record.healthStatus,
    record.comment ?? "",
  ];

  return fields.map(escapeCsvField).join(",");
}

export function exportToCsv(
  records: EnrichedDnsRecord[],
  outputPath?: string
): string {
  const lines = [CSV_HEADERS.join(",")];

  for (const record of records) {
    lines.push(recordToCsvRow(record));
  }

  const csv = lines.join("\n") + "\n";

  if (outputPath) {
    writeFileSync(outputPath, csv, "utf-8");
    console.log(`Exported ${records.length} records to ${outputPath}`);
  } else {
    process.stdout.write(csv);
  }

  return csv;
}
