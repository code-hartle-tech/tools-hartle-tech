# 🤖 ruflo

[ruflo](https://github.com/ruvnet/ruflo) (formerly **claude-flow**) is a multi-agent orchestration layer for Claude Code. It bolts on coordinated swarms, vector memory, federation, and a daemon-based background-worker tier on top of a normal Claude Code install.

**What we use it for**: experiments in coordinated multi-agent work, mostly in our [Medusa](https://medusa.hartle.tech) and [DumpSock](https://dumpsock.hartle.tech) projects.

**What we wish we'd known up front**: the CLI surface is sprawling, the autopilot pattern is fragile, and the documented "all agents in one message, SendMessage between them" pattern needs adaptation. See [Lessons learned](./docs/lessons-learned) for the long version.

## Quick links

- 🚀 **[Quick start](./docs/quick-start)** — install + first swarm in five minutes
- 📋 **[Cheatsheet](./docs/cheatsheet)** — our distilled command reference (the commands we actually use)
- 🩹 **[Lessons learned](./docs/lessons-learned)** — the things that bit us, and how we got past them

## At a glance

| | Value |
|---|---|
| **Upstream** | [ruvnet/ruflo](https://github.com/ruvnet/ruflo) (formerly claude-flow) |
| **License** | MIT (upstream) |
| **Install** | `npx -y -p ruflo -- ruflo init` |
| **Runtime cost** | Uses your Claude Code session for LLM work — no separate API key required when integrated with Claude Code's headless mode |
| **Side-effects on a project** | Writes `.claude-flow/`, `.claude/agents/`, `.claude/commands/`, `.claude/helpers/`, `.mcp.json` |
| **Our verdict (May 2026)** | Useful for the agent definitions + Claude Code Agent-tool pattern. The CLI's autopilot / hive-mind launchers are best treated as experimental — they don't reliably dispatch work in our experience. |

## What ruflo gives you (in our usage)

- **A library of pre-defined "agent personas"** (`security-auditor`, `system-architect`, `researcher`, `tester`, `reviewer`, etc.) in `.claude/agents/v3/*.md`. These work as `subagent_type` values for Claude Code's native Agent tool. **This is the most useful part.**
- **A vector memory store** (`ruvector.db`) — useful when you want cross-session pattern learning.
- **A daemon-based background-worker tier** (map, audit, optimize, consolidate, testgaps) — periodic workers that try to run when system resources allow. We've found this to defer aggressively under load.
- **An MCP server** (`mcp__ruflo__*`) — optional, autoStart=false by default. When started, exposes ruflo's coordination primitives as MCP tools inside Claude Code.

## What ruflo doesn't do (in our experience)

- **Autonomous unsupervised agent work without an active Claude Code session.** Autopilot is a Stop-hook nag system that re-engages Claude Code; if no Claude session is interacting with the project, the autopilot iteration counter doesn't move.
- **Reliably dispatch work via `agent spawn` + `--task` alone.** The agent registers and stays idle. Dispatch needs Claude Code's Agent tool with the agent persona as `subagent_type`.
- **Propagate `--dangerously-skip-permissions` through `hive-mind spawn --claude`.** The spawned subprocess gets `permissionMode: default` and Write tools get blocked.

See [Lessons learned](./docs/lessons-learned) for the longer story.

## Where the patterns came from

We discovered these working with ruflo on Medusa + DumpSock during May 2026. They're documented from first-hand experience — not derived from ruflo's own README. Upstream docs are authoritative for what ruflo **claims** to do; this site documents what **we observed**.
