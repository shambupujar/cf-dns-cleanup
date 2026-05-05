# Cloudflare Zone Migration Checklist

## Pre-Migration: Cleanup Phase

- [ ] Export all DNS records to CSV for audit
- [ ] Review and delete unused DNS records (sort by query count)
- [ ] Document which records are proxied vs DNS-only

## Features to Audit Before Migration

### DNS (handled by this tool)
- [ ] All A/AAAA/CNAME records
- [ ] MX records (email delivery)
- [ ] TXT records (SPF, DKIM, DMARC, domain verification)
- [ ] SRV records
- [ ] NS delegations for subdomains

### Rules
- [ ] Page Rules (legacy, max 125) — redirects, cache settings, SSL mode overrides
- [ ] Redirect Rules (Single Redirects + Bulk Redirects)
- [ ] Transform Rules — URL rewrites, header modifications
- [ ] Configuration Rules — per-path settings overrides

### Security
- [ ] WAF Custom Rules — any custom firewall expressions
- [ ] Rate Limiting Rules — threshold-based blocking
- [ ] IP Access Rules — zone-level allow/block lists
- [ ] Bot Management rules (if on Enterprise/Business plan)
- [ ] Managed WAF rulesets — check which are enabled and any overrides

### SSL/TLS
- [ ] SSL/TLS encryption mode (Off / Flexible / Full / Full Strict)
- [ ] Minimum TLS version setting
- [ ] Custom certificates (uploaded to Cloudflare)
- [ ] Origin CA certificates — **these are account-scoped, must be reissued in new account**
- [ ] Client certificates (mTLS) — if API endpoints use mutual TLS
- [ ] Certificate packs / Advanced Certificate Manager settings

### Performance & Caching
- [ ] Cache Rules — custom TTLs, bypass rules
- [ ] Argo Smart Routing — check if enabled (paid add-on)
- [ ] Tiered Caching topology
- [ ] Auto Minify / Polish / Mirage settings
- [ ] Early Hints configuration

### Workers & Pages (already migrated)
- [x] Workers scripts
- [ ] Workers Routes — verify route patterns match in new account
- [ ] Workers KV namespaces — if any are bound
- [ ] Workers Secrets/environment variables
- [ ] Durable Objects (if used)

### Email
- [ ] Email Routing — forwarding rules and catch-all
- [ ] DMARC Management (if using Cloudflare's DMARC tool)

### Network
- [ ] Spectrum applications (TCP/UDP proxy)
- [ ] Load Balancers — pools, monitors, steering policies
- [ ] Custom hostname (Cloudflare for SaaS)
- [ ] gRPC / WebSocket settings

### Other
- [ ] R2 buckets linked via custom domains
- [ ] Waiting Room configurations
- [ ] Zaraz (third-party tool manager)
- [ ] Web Analytics (if using Cloudflare's JS beacon)
- [ ] Notification/alert policies for this zone
- [ ] API Shield — schema validation, sequence rules

## Migration Steps (after cleanup)

1. [ ] Export final DNS records from old account (API JSON format)
2. [ ] Document all settings from sections above
3. [ ] Add zone to new Cloudflare account
4. [ ] Import DNS records into new zone
5. [ ] Recreate Page Rules and Redirect Rules
6. [ ] Configure SSL/TLS settings
7. [ ] Reissue Origin CA certificates if needed
8. [ ] Verify Workers routes are correct
9. [ ] Recreate any WAF/security rules
10. [ ] Update nameservers at registrar
11. [ ] Monitor DNS propagation (check with `dig` or DNS checker)
12. [ ] Verify all services are working post-migration
13. [ ] Delete zone from old account (after 48h confirmation period)

## Risks & Gotchas

- **Nameserver change propagation**: Cloudflare assigns different NS per account. Registrar update can take up to 48h to fully propagate, though usually <1h.
- **Origin CA certs are account-bound**: If your origin servers use Cloudflare Origin CA certificates, they will stop being trusted once the zone moves. Reissue in new account and deploy to origins BEFORE the cutover.
- **Pending DNS changes during cutover**: Any changes made in the old zone after you snapshot won't carry over. Freeze changes before migration.
- **API tokens**: Existing API tokens in the old account won't work for the new zone. Update any CI/CD or automation that uses zone-scoped tokens.
- **Analytics history**: Zone analytics do NOT transfer between accounts. Export/screenshot anything you need.
