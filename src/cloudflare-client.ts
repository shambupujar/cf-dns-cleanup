import type {
  CloudflareConfig,
  CloudflareDeleteResponse,
  CloudflareListResponse,
  DnsRecord,
  AnalyticsResponse,
} from "./types.js";

export class CloudflareClient {
  private baseUrl = "https://api.cloudflare.com/client/v4";
  private headers: Record<string, string>;
  private zoneId: string;

  constructor(config: CloudflareConfig) {
    this.zoneId = config.zoneId;
    this.headers = {
      Authorization: `Bearer ${config.apiToken}`,
      "Content-Type": "application/json",
    };
  }

  async getAllDnsRecords(): Promise<DnsRecord[]> {
    const allRecords: DnsRecord[] = [];
    let page = 1;
    const perPage = 100;

    while (true) {
      const url = `${this.baseUrl}/zones/${this.zoneId}/dns_records?page=${page}&per_page=${perPage}`;
      const response = await fetch(url, { headers: this.headers });

      if (!response.ok) {
        throw new Error(
          `Failed to fetch DNS records: ${response.status} ${response.statusText}`
        );
      }

      const data =
        (await response.json()) as CloudflareListResponse<DnsRecord>;

      if (!data.success) {
        throw new Error(
          `Cloudflare API error: ${data.errors.map((e) => e.message).join(", ")}`
        );
      }

      allRecords.push(...data.result);

      if (page >= data.result_info.total_pages) {
        break;
      }
      page++;
    }

    return allRecords;
  }

  async deleteDnsRecord(recordId: string): Promise<boolean> {
    const url = `${this.baseUrl}/zones/${this.zoneId}/dns_records/${recordId}`;
    const response = await fetch(url, {
      method: "DELETE",
      headers: this.headers,
    });

    if (!response.ok) {
      throw new Error(
        `Failed to delete record: ${response.status} ${response.statusText}`
      );
    }

    const data = (await response.json()) as CloudflareDeleteResponse;
    return data.success;
  }

  async getDnsAnalytics(): Promise<Map<string, number>> {
    const now = new Date();
    const since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const params = new URLSearchParams({
      dimensions: "queryName",
      metrics: "queryCount",
      since: since.toISOString(),
      until: now.toISOString(),
      limit: "10000",
    });

    const url = `${this.baseUrl}/zones/${this.zoneId}/dns_analytics/report?${params.toString()}`;
    const response = await fetch(url, { headers: this.headers });

    const queryMap = new Map<string, number>();

    if (!response.ok) {
      console.warn(
        `Warning: Could not fetch DNS analytics (${response.status}). Query counts will be unavailable.`
      );
      return queryMap;
    }

    const data = (await response.json()) as AnalyticsResponse;

    if (data.success && data.result?.rows) {
      for (const row of data.result.rows) {
        queryMap.set(row.dimensions.queryName, row.metrics.queryCount);
      }
    }

    return queryMap;
  }
}
