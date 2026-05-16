---
layout: home
hero:
  name: tools.hartle.tech
  text: Our hands-on tool notes.
  tagline: Quick-starts, cheatsheets, gotchas, and lessons-learned for the tools, libraries, and platforms HARTLE.TECH uses across our projects. Written from experience — not a re-publication of upstream docs.
  actions:
    - theme: brand
      text: Start with ruflo
      link: /ruflo/
    - theme: alt
      text: GitHub
      link: https://github.com/code-hartle-tech/tools-hartle-tech

features:
  - icon: 🤖
    title: ruflo
    details: Claude Code multi-agent orchestration layer. The legitimate patterns vs the documented-but-not-quite-working ones. Quick start, cheatsheet, hard-won lessons.
    link: /ruflo/
    linkText: Open ruflo notes →
  - icon: 🚧
    title: More tools soon
    details: As we use a tool across one of our projects and stumble onto something worth writing down, it gets a section here. Watch the GitHub repo for additions.
---

## What lives where

Each tool section follows the same shape:

| URL | What's there |
|---|---|
| `/<tool>/` | Tool landing — what is this thing + why we use it + key links |
| `/<tool>/docs/` | Public docs — quick-start, cheatsheets, our hands-on findings |
| `/<tool>/wiki/` | Internal wiki — **tailnet-only** candid notes (gotchas with internal context) |

If you can see `/wiki/` links, you're on the HARTLE.TECH tailnet. Otherwise they 404 — by design, enforced at the Caddy layer.

## Why this exists

We use a lot of tools across [NearTrace](https://github.com/code-hartle-tech/neartrace-android-mvp), [Nosferato](https://github.com/code-hartle-tech/nosferatos), [DumpSock](https://dumpsock.hartle.tech), [Medusa](https://medusa.hartle.tech), [hartle.tech-terraform](https://github.com/code-hartle-tech/hartle.tech-terraform), and others. When we figure out the actually-working pattern for one, we want it written down once — and findable next time.

**Rule:** what's here is **our experience**. The upstream tool's docs are authoritative for the tool itself; we link to them for canonical reference. Our value-add is the "we stumbled onto X in project Y; this is how we got around it" layer.

## Contact

[contact@hartle.tech](mailto:contact@hartle.tech)
