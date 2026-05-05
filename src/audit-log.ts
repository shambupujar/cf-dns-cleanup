import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { DnsRecord } from "./types.js";

export interface DeletedRecordEntry {
  id: string;
  type: string;
  name: string;
  content: string;
  proxied: boolean;
  ttl: number;
  created_on: string;
  comment?: string;
  deleted_at: string;
}

const AUDIT_LOG_FILE = "deleted-records.json";

function loadAuditLog(): DeletedRecordEntry[] {
  if (!existsSync(AUDIT_LOG_FILE)) {
    return [];
  }
  const raw = readFileSync(AUDIT_LOG_FILE, "utf-8");
  return JSON.parse(raw) as DeletedRecordEntry[];
}

function saveAuditLog(entries: DeletedRecordEntry[]): void {
  writeFileSync(AUDIT_LOG_FILE, JSON.stringify(entries, null, 2) + "\n", "utf-8");
}

export function logDeletion(record: DnsRecord): void {
  const entries = loadAuditLog();
  entries.push({
    id: record.id,
    type: record.type,
    name: record.name,
    content: record.content,
    proxied: record.proxied,
    ttl: record.ttl,
    created_on: record.created_on,
    comment: record.comment,
    deleted_at: new Date().toISOString(),
  });
  saveAuditLog(entries);
}

export function getDeletedRecords(): DeletedRecordEntry[] {
  return loadAuditLog();
}
