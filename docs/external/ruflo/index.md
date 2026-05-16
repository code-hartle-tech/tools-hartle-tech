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

- **A library of pre-defined "agent personas"** (`security-auditor`, `system-architect`, `researcher`, `tester`, `reviewer`, etc.) in `.claude/agents/<category>/*.md` — categories like `core/`, `development/`, `consensus/`, `security/`, `devops/`, etc. (98 files in our medusa install at `v3.7.0-alpha.39`; upstream docs cite "87 documented" types.) These work as `subagent_type` values for Claude Code's native Agent tool. **This is the most useful part.**
- **A vector memory store** (`ruvector.db`) — useful when you want cross-session pattern learning.
- **A daemon-based background-worker tier** (map, audit, optimize, consolidate, testgaps) — periodic workers that try to run when system resources allow. We've found this to defer aggressively under load.
- **An MCP server** (`mcp__ruflo__*`) — optional, autoStart=false by default. When started, exposes ruflo's coordination primitives as MCP tools inside Claude Code.

## What ruflo doesn't do (in our experience)

- **Autonomous unsupervised agent work without an active Claude Code session.** Autopilot is a Stop-hook driver — `ruflo autopilot enable` registers a `.claude/settings.json` Stop hook that runs `autopilot check` on every Claude Code turn-end; the check returns `{allowStop: false, continueWith: <prompt>}` which the harness uses to re-engage. With no active Claude session, no Stop hook fires, so the iteration counter stays at 0. (Confirmed in the autopilot source: [`v3/@claude-flow/cli/src/commands/autopilot.ts`](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/autopilot.ts).)
- **Reliably dispatch work via `agent spawn --task` alone.** The CLI calls `agent_spawn` only — the task string is persisted to agent config, but `agent_execute` is never invoked, so no work happens until something downstream (Claude Code's Task tool, an MCP client, or a manual orchestrator) picks it up. ([upstream source](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/agent.ts))

See [Lessons learned](./docs/lessons-learned) for the longer story.

## Where the patterns came from

We discovered these working with ruflo on Medusa + DumpSock during May 2026. They're documented from first-hand experience — not derived from ruflo's own README. Upstream docs are authoritative for what ruflo **claims** to do; this site documents what **we observed**.
