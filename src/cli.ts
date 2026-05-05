#!/usr/bin/env node

import "dotenv/config";
import type { CloudflareConfig } from "./types.js";
import { CloudflareClient } from "./cloudflare-client.js";
import { checkAllRecordsHealth } from "./health-check.js";
import { enrichRecords, sortByQueryCount } from "./enrichment.js";
import { runInteractiveReview } from "./review.js";
import { exportToCsv } from "./csv-export.js";

function getConfig(): CloudflareConfig {
  const apiToken = process.env["CLOUDFLARE_API_TOKEN"];
  const zoneId = process.env["CLOUDFLARE_ZONE_ID"];

  if (!apiToken) {
    console.error("Error: CLOUDFLARE_API_TOKEN environment variable is required");
    process.exit(1);
  }

  if (!zoneId) {
    console.error("Error: CLOUDFLARE_ZONE_ID environment variable is required");
    process.exit(1);
  }

  return { apiToken, zoneId };
}

async function fetchAndEnrich(client: CloudflareClient) {
  console.log("Fetching DNS records...");
  const records = await client.getAllDnsRecords();
  console.log(`Found ${records.length} DNS records.`);

  // Analytics disabled — API returns 500 on current plan
  // console.log("Fetching DNS analytics (last 30 days)...");
  // const queryMap = await client.getDnsAnalytics();
  // console.log(`Analytics data available for ${queryMap.size} record names.`);
  const queryMap = new Map<string, number>();

  console.log("Running health checks (DNS resolution)...");
  const healthMap = await checkAllRecordsHealth(records, (current, total) => {
    process.stdout.write(`\r  Checked ${current}/${total} records`);
  });
  console.log("\n");

  const enriched = enrichRecords(records, queryMap, healthMap);
  return sortByQueryCount(enriched);
}

async function main() {
  const command = process.argv[2];

  if (!command || command === "--help" || command === "-h") {
    console.log(`
cf-dns-cleanup - Interactive Cloudflare DNS record cleanup tool

Usage:
  cf-dns-cleanup review          Interactive review and delete records
  cf-dns-cleanup export [file]   Export all records to CSV

Environment variables:
  CLOUDFLARE_API_TOKEN    Cloudflare API token with DNS:Edit permission
  CLOUDFLARE_ZONE_ID      Zone ID for the target domain

Examples:
  cf-dns-cleanup review
  cf-dns-cleanup export dns-records.csv
  cf-dns-cleanup export              # outputs to stdout
`);
    process.exit(0);
  }

  const config = getConfig();
  const client = new CloudflareClient(config);

  switch (command) {
    case "review": {
      const records = await fetchAndEnrich(client);
      await runInteractiveReview(records, client);
      break;
    }

    case "export": {
      const outputFile = process.argv[3];
      const records = await fetchAndEnrich(client);
      exportToCsv(records, outputFile);
      break;
    }

    default:
      console.error(`Unknown command: ${command}`);
      console.error('Use "review" or "export". Run with --help for usage.');
      process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
