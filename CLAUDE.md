# tools.hartle.tech — Claude house rules

Inherits HARTLE.TECH org-wide rules (Nine Golden Rules, etc.). For the full handoff see `hartle-tech-wiki/docs/internal/claude/handoff.md` served at https://void.hartle.tech/claude/handoff.

This file documents what's project-specific.

## What this site is

A reference site for the tools we use. Public per-tool docs at `tools.hartle.tech/<tool>/docs/`, tailnet-only wiki sections at `tools.hartle.tech/<tool>/wiki/`. Served by Caddy on the OVH VPS — same self-host pattern as `dumpsock.hartle.tech` and `medusa.hartle.tech`.

## Adding a new tool

1. Create `docs/external/<tool>/index.md` — landing for the tool section
2. Create `docs/external/<tool>/docs/` — public content (quick-start, cheatsheet, lessons-learned)
3. Create `docs/internal/<tool>/wiki/` — tailnet-only candid notes (gotchas with internal context)
4. Wire nav + sidebar in `docs/external/.vitepress/config.ts` and `docs/internal/.vitepress/config.ts`
5. Add the tool card to `docs/external/index.md` (landing page)

## Voice

Public docs (`<tool>/docs/`):
- First-person plural ("we", "our")
- "In our project X, we stumbled onto Y; here's how we worked around it"
- Reference upstream for canonical material; **don't reproduce** their docs
- Cheatsheets are OUR distilled command reference, our own composition
- No operator name. HARTLE.TECH + `contact@hartle.tech` only
- Apache-2.0 + NOTICE attribution

Internal wiki (`<tool>/wiki/`):
- Candid technical notes — project names, internal paths, in-progress investigations allowed
- Tailnet-only access is enforced by Caddy, not by content sanitization
- Still no secrets (Rule #1)

## Brand

Cool engineering blue (#1E40AF primary, amber accents) + Space Grotesk headings + Inter body + JetBrains Mono. Same font family as DumpSock + Medusa for portfolio cohesion; different color so the visual identity is distinguishable.

## Things that need explicit operator approval

- Adding a new tool that reproduces non-trivial upstream content
- Joining the primary tailnet `hartley-pancake`
- Making the repo private (we landed on public per the OSS philosophy)
- Any change that touches `hartle.tech-terraform` directly — operator reviews via PR
