# cf-dns-cleanup

Interactive CLI tool for auditing and cleaning up Cloudflare DNS records before a zone migration.

## Features

- **Interactive review** — Walk through records one at a time, sorted by query count (dead records first)
- **DNS analytics** — Shows 30-day query count per record
- **Health checks** — DNS resolution check to identify records pointing to dead targets
- **CSV export** — Full export with enrichment data for spreadsheet review
- **Immediate deletion** — Delete records on the spot with confirmation

## Prerequisites

- Node.js 18+
- A Cloudflare API token with these permissions scoped to your zone:
  - `DNS:Read`
  - `DNS:Edit`
  - `Analytics:Read`

## Setup

```bash
npm install
npm run build
```

## Configuration

Copy the sample env file and fill in your values:

```bash
cp .env.sample .env
```

```env
CLOUDFLARE_API_TOKEN=your-api-token-here
CLOUDFLARE_ZONE_ID=your-zone-id-here
```

### Finding your Zone ID

1. Log in to the Cloudflare dashboard
2. Select your domain (e.g., example.com)
3. On the Overview page, the **Zone ID** is in the right sidebar under "API"

### Creating an API Token

1. Go to **My Profile** → **API Tokens** → **Create Token**
2. Select **Create Custom Token**
3. Configure the token:

| Setting | Value |
|---------|-------|
| Token name | `cf-dns-cleanup` |
| Permissions | `Zone > DNS > Edit` |
| | `Zone > Analytics > Read` |
| Zone Resources | Include → Specific zone → `your-domain.com` |
| TTL | Set an expiry date (recommended: after migration is complete) |

4. Click **Continue to summary** → **Create Token**
5. Copy the token immediately (it won't be shown again)

The token requires:
- **DNS:Edit** — to list and delete DNS records
- **Analytics:Read** — to fetch 30-day query counts per record

Scoping the token to a specific zone ensures it cannot affect other domains in the account.

## Usage

### Interactive Review

Review records one at a time, starting with the least queried (most likely dead):

```bash
npm run review
```

Example session:

```
Fetching DNS records...
Found 523 DNS records.
Fetching DNS analytics (last 30 days)...
Analytics data available for 312 record names.
Running health checks (DNS resolution)...
  Checked 523/523 records

Starting interactive review of 523 records.
Records are sorted by query count (lowest first).

────────────────────────────────────────────────────
  Record 1/523
────────────────────────────────────────────────────
  Type:        CNAME
  Name:        old-staging.example.com
  Content:     staging-2021.herokuapp.com
  Proxied:     Yes (orange)
  TTL:         Auto
  Created:     2021-03-15
  Queries(30d): 0
  Health:      unhealthy [DEAD]
────────────────────────────────────────────────────
? What do you want to do with this record? (Use arrow keys)
❯ Skip (keep)
  Delete
  Quit review

? Confirm DELETE CNAME old-staging.example.com -> staging-2021.herokuapp.com? (y/N)
  Deleted: old-staging.example.com
```

### Export to CSV

Export all records with full enrichment data:

```bash
# Export to file
npm run export -- dns-records.csv

# Export to stdout (pipe to other tools)
npm run export
```

CSV columns: `type`, `name`, `content`, `proxied`, `ttl`, `created_date`, `query_count_30d`, `health_status`, `comment`

### Help

```bash
npm start -- --help
```

## Workflow

1. **Export first** — Run `npm run export -- before-cleanup.csv` to snapshot the current state
2. **Review** — Run `npm run review` to interactively prune dead records
3. **Export again** — Run `npm run export -- after-cleanup.csv` to capture the final state
4. **Migrate** — Use the cleaned-up zone for your migration

## Project Structure

```
src/
├── cli.ts               # Entry point and command routing
├── cloudflare-client.ts # Cloudflare API interactions
├── types.ts             # TypeScript interfaces
├── health-check.ts      # DNS resolution checks
├── enrichment.ts        # Combines records + analytics + health
├── review.ts            # Interactive inquirer review loop
└── csv-export.ts        # CSV export
```
