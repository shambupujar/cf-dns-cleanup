import inquirer from "inquirer";
import type { EnrichedDnsRecord } from "./types.js";
import type { CloudflareClient } from "./cloudflare-client.js";
import { logDeletion } from "./audit-log.js";

function formatRecord(record: EnrichedDnsRecord, index: number, total: number): string {
  const proxiedLabel = record.proxied ? "Yes (orange)" : "No (grey)";
  const ttlLabel = record.ttl === 1 ? "Auto" : `${record.ttl}s`;
  const queryLabel =
    record.queryCount30d === null ? "N/A" : record.queryCount30d.toString();
  const healthLabel = record.healthStatus;
  const healthIcon =
    record.healthStatus === "healthy"
      ? "[OK]"
      : record.healthStatus === "unhealthy"
        ? "[DEAD]"
        : "[?]";

  return `
────────────────────────────────────────────────────
  Record ${index + 1}/${total}
────────────────────────────────────────────────────
  Type:        ${record.type}
  Name:        ${record.name}
  Content:     ${record.content}
  Proxied:     ${proxiedLabel}
  TTL:         ${ttlLabel}
  Created:     ${record.created_on.split("T")[0]}
  Queries(30d): ${queryLabel}
  Health:      ${healthLabel} ${healthIcon}
  ${record.comment ? `Comment:     ${record.comment}` : ""}
────────────────────────────────────────────────────`;
}

export async function runInteractiveReview(
  records: EnrichedDnsRecord[],
  client: CloudflareClient
): Promise<{ deleted: number; skipped: number }> {
  let deleted = 0;
  let skipped = 0;

  console.log(`\nStarting interactive review of ${records.length} records.`);
  console.log("Records are sorted by query count (lowest first).\n");

  for (let i = 0; i < records.length; i++) {
    const record = records[i]!;
    console.log(formatRecord(record, i, records.length));

    const { action } = await inquirer.prompt<{ action: string }>([
      {
        type: "input",
        name: "action",
        message: "[s]kip, [q]uit, or type 'delete' to remove:",
        default: "s",
      },
    ]);

    const input = action.trim().toLowerCase();

    if (input === "q") {
      console.log("\nReview session ended early.");
      break;
    }

    if (input === "delete") {
      try {
        await client.deleteDnsRecord(record.id);
        logDeletion(record);
        console.log(`  Deleted: ${record.name}`);
        deleted++;
      } catch (err) {
        console.error(
          `  Failed to delete: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    } else {
      skipped++;
    }
  }

  console.log(`\nReview complete. Deleted: ${deleted}, Skipped: ${skipped}`);
  return { deleted, skipped };
}
