export interface CloudflareConfig {
  apiToken: string;
  zoneId: string;
}

export interface DnsRecord {
  id: string;
  type: string;
  name: string;
  content: string;
  proxied: boolean;
  ttl: number;
  created_on: string;
  modified_on: string;
  priority?: number;
  comment?: string;
}

export interface EnrichedDnsRecord extends DnsRecord {
  queryCount30d: number | null;
  healthStatus: "healthy" | "unhealthy" | "unknown";
}

export interface CloudflareListResponse<T> {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: T[];
  result_info: {
    page: number;
    per_page: number;
    total_pages: number;
    count: number;
    total_count: number;
  };
}

export interface CloudflareDeleteResponse {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  result: { id: string } | null;
}

export interface AnalyticsRow {
  dimensions: { queryName: string };
  metrics: { queryCount: number };
}

export interface AnalyticsResponse {
  success: boolean;
  result: {
    rows: AnalyticsRow[];
  };
}
