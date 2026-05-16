# tools.hartle.tech — Internal Wiki

Tailnet-only candid notes for the tools HARTLE.TECH uses.

## Tools with wiki sections

- 🤖 **[ruflo](/ruflo/wiki/)** — internal-side notes on our ruflo experiments (Medusa + DumpSock)

More as we add coverage.

## Voice

This side of the site is for **candid technical notes** — project names, internal paths, in-progress investigations are fair game. Tailnet-only access is enforced at the Caddy layer (`remote_ip` matcher on CGNAT 100.64.0.0/10 + fd7a:115c:a1e0::/48), but **no secrets** ever — Rule #1.

When something graduates to public-safe, sanitize and push to `docs/external/<tool>/docs/`.
