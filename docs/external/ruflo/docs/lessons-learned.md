# ruflo — lessons learned (the hard way)

A field log from our May 2026 sessions trying to make ruflo do real coordinated work in [Medusa](https://medusa.hartle.tech) and [DumpSock](https://dumpsock.hartle.tech). Documented for the next person (probably us) who hits the same things.

Tested against **ruflo v3.7.0-alpha.39** on macOS.

> **Upstream-tracker policy:** every concrete bug we cite here links to the matching issue on `ruvnet/ruflo` if one exists. If you find a claim getting fixed upstream, please open a PR against [this page](https://github.com/code-hartle-tech/tools-hartle-tech/blob/develop/docs/external/ruflo/docs/lessons-learned.md) so we update our notes — we want to know the moment any of these stops being a real bug.

## TL;DR — five real things

> **Audit note (2026-05-16):** This page has been audited against the actual `ruvnet/ruflo` source — two of our original five claims needed correction. The version below is the corrected version. See [Audit log](#audit-log) at the bottom for what changed and why.

1. **`ruflo agent spawn --task "..."` registers the agent but doesn't dispatch.** Per [upstream source](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/agent.ts), the CLI calls `agent_spawn` only — the task string IS persisted to agent config, but `agent_execute` (the function that actually runs the agent against the LLM) is never invoked. So the agent sits `idle / taskCount: 0` until something downstream (Claude Code's Task tool, an MCP client, the autopilot loop) picks up the work. ↗ upstream: [ruvnet/ruflo#1448](https://github.com/ruvnet/ruflo/issues/1448) — *agent_spawn results not retrievable* (closed 2026-04-02; the dispatch-side gap is still observable on v3.7.0-alpha.39).
2. **`ruflo autopilot run` is not a real subcommand.** Per [upstream source](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/autopilot.ts), the registered subcommands are `status / enable / disable / config / reset / log / learn / history / predict / check`. To trigger an iteration manually, use `ruflo autopilot check`. If you type `autopilot run "..."`, the CLI argv parser doesn't match any subcommand and prints help. ↗ upstream: no matching issue at time of writing; if you file one, link here.
3. **Autopilot is a Stop-hook driver, not a background runner.** `ruflo autopilot enable` registers a `.claude/settings.json` Stop hook that calls `autopilot check` on every Claude Code turn-end. The check returns `{allowStop: false, continueWith: <prompt>}`, which Claude Code uses to re-engage. With no active Claude Code session in the project, no Stop hook fires, so the iteration counter stays at 0. Per [upstream source](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/autopilot.ts) there is no `setInterval` / cron / worker — autopilot is purely reactive. ↗ design doc: [ADR-072 — autopilot-persistent-completion](https://github.com/ruvnet/ruflo/blob/main/v3/implementation/adrs/ADR-072-autopilot-persistent-completion.md). ↗ related: [ruvnet/ruflo#1700](https://github.com/ruvnet/ruflo/issues/1700).
4. **`hive-mind spawn --claude` DOES propagate `--dangerously-skip-permissions` when you pass it explicitly.** Our earlier docs said it didn't — that claim was wrong. Per [upstream source](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/hive-mind.ts): the spawn path conditionally appends `'--dangerously-skip-permissions'` to `claudeArgs` when `flags['dangerously-skip-permissions'] === true && !flags['no-auto-permissions']`, then `childSpawn('claude', claudeArgs, ...)`. If you saw `permissionMode: default` in the inner subprocess, the likely causes are (a) you didn't pass the flag to the `ruflo` command itself, (b) `--no-auto-permissions` was set in your config, or (c) you hit the unrelated [#1780](https://github.com/ruvnet/ruflo/issues/1780) where `--mcp-config` slurped the prompt (closed 2026-05-06). ↗ related PR tracking long-term direction: [#1599](https://github.com/ruvnet/ruflo/pull/1599) — replace `--dangerously-skip-permissions` with safe tool allowlists.
5. **The CLI surface is inconsistent** between `agent spawn` and `route task --agent`. Per [route.ts](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/route.ts), the Q-learning router's `AGENT_TYPES` table has exactly **8 entries**: coder, tester, reviewer, architect, researcher, optimizer, debugger, documenter. Per [agents/spawn.md](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/.claude/commands/agents/spawn.md), `agent spawn -t` accepts **87 documented specialized types** backed by 107 `.claude/agents/*.md` definitions upstream (98 files in our medusa install at v3.7.0-alpha.39). Specialized types reachable via spawn aren't reachable via route. ↗ upstream: no matching issue at time of writing.

## What we tried that didn't work

### Attempt 1: `ruflo agent spawn -t security-auditor --task "..."`

We created an agent with the `security-auditor` persona and the task as an argument. The agent registered successfully (we could see it in `agent list`). Status: `idle`, `taskCount: 0`, `health: 1`. The task string was stored in the agent's `config.task` field in `.claude-flow/agents/store.json`. **Nothing dispatched.** No tool calls. No file writes. No LLM activity in any log.

**What went wrong:** in ruflo's model, the agent record and the task record are separate entities. `agent spawn --task` stores the task as agent config metadata, but doesn't create a Task in the swarm-tasks queue or assign it to anyone. The agent has no work to do.

### Attempt 2: `ruflo autopilot run "..."`

We typed `npx -y -p ruflo -- ruflo autopilot run "long task description"`. ruflo printed the autopilot help text. We assumed it was a parsing issue and tried with quoting variations. Same result every time.

**What went wrong:** there's no `run` subcommand of `autopilot`. The CLI tab-completion docs imply it exists (we found this in a few places), but it doesn't. The task string just gets ignored.

### Attempt 3: `ruflo autopilot enable` after `ruflo task create -t research -d "..."`

We created the task properly via `task create`, enabled the autopilot, and waited. Iterations stayed at `0/50`. After 10 minutes of staring at it, the autopilot log showed exactly one `re-engaging` event — and the "remaining tasks" displayed in autopilot status were leftover team-tasks from other projects (Claude Code's own TaskCreate state, picked up by ruflo's autopilot source filter), not our new task.

**What went wrong:** autopilot iterates only when its Stop-hook fires, i.e., when a Claude Code session in the project is finishing a turn. We had no active Claude session interacting with the project at the time. The `re-engaging` we did see was the autopilot's reaction to ONE earlier session event; nothing has fired since.

### Attempt 4: `ruflo hive-mind spawn -n 5 --claude --non-interactive -o "..."`

We initialized a hive-mind, spawned 5 workers, then launched a Claude Code subprocess with `--claude --non-interactive`. The subprocess DID launch (we could see `/Users/vz/.local/bin/claude` in `ps`), it DID read project files, it DID emit JSON-stream events for several tool calls. **Then it died trying to write the output file.** Error in the stream:

> "Claude requested permissions to write to /Users/vz/Projects/medusa/research/marauder-deauth-patch-swarm.md, but you haven't granted it yet."

**What we wrote at the time:** that ruflo's `--dangerously-skip-permissions [default: true]` flag wasn't propagating to the spawned `claude`.

**Audit correction (2026-05-16):** that claim turned out to be wrong. The upstream `hive-mind spawn --claude` code path ([source](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/hive-mind.ts)) explicitly appends `--dangerously-skip-permissions` to the `claude` argv when `flags['dangerously-skip-permissions'] === true && !flags['no-auto-permissions']`. The most likely real causes for our `permissionMode: default` observation are: (a) we didn't pass the flag to the `ruflo` command on the outer invocation (CLI default is `true` BUT the second-pass invocation may have differed); (b) some interaction with [#1780](https://github.com/ruvnet/ruflo/issues/1780) — `--mcp-config` slurping the prompt — that left the inner `claude` call mis-shaped. We didn't capture the exact outer-CLI argv at the time, so we can't replay it cleanly today.

### Attempt 5: invoking `claude` directly with the saved hive-mind prompt

We bypassed the ruflo launcher entirely and ran `claude --dangerously-skip-permissions --print < .hive-mind/sessions/hive-mind-prompt-*.txt`. This time `permissionMode: bypassPermissions` was confirmed in the init event; the subprocess did 8 tool calls, read several files. **Then it died mid-stream**, no final `result` event, no file written.

**What went wrong:** unclear — likely the parent shell got reaped or the subprocess was killed externally. We tried again with `nohup` + `disown` detachment but the allowlist denied that combo.

## The pattern that actually worked

After all of the above, we re-read `.claude/RUFLO_GUIDANCE.md` (the file ruflo's own init drops into the project) and noticed this line:

> "Agent tool handles execution (agents, files, code, git). MCP tools handle coordination (swarm, memory, hooks). CLI is the same via Bash."

The "Agent tool" referenced there is **Claude Code's built-in Agent tool**, not the `ruflo agent` CLI. The guidance file even shows an example where you spawn ALL the agents in ONE message of the parent Claude Code session, naming each one for SendMessage routing, with `run_in_background: true`.

We tried this. **It worked.** Five named subagents, pipeline topology (researcher → protocol-analyst → asm-reader → security-reviewer → writer), each producing its section as its final response. The final `writer` agent wrote the output file via the Write tool.

Two adaptations were needed:

1. **SendMessage doesn't propagate to subagents.** Only the orchestrating parent session has it. So the "agents message each other" pattern in the guidance doc is aspirational — each subagent has to produce its section as its final response, and the orchestrator (the parent session) manually relays content into the next subagent's prompt.

2. **Agents told to "wait for SendMessage" terminate immediately.** The runtime treats no-active-work as completion. Each subagent has to do real work in its single turn — reading project files, producing the section — rather than blocking on an inbox poll.

With those adaptations, the pattern produced a 31-KB markdown file with 5 Mermaid diagrams covering the topic the agents were given. The output is in the medusa repo at [`research/marauder-deauth-patch-swarm.md`](https://github.com/code-hartle-tech/medusa/blob/develop/research/marauder-deauth-patch-swarm.md).

## So what's ruflo actually useful for

In our usage today:

- **The agent persona library** at `.claude/agents/<category>/*.md`. These work as `subagent_type` values for Claude Code's Agent tool. The `security-auditor`, `system-architect`, `researcher`, `reviewer`, `tester` are the ones we reach for most.
- **Vector memory** via `ruvector.db` — useful for cross-session pattern learning when we want it.
- **The daemon's periodic workers** — when system resources let them run, they do useful background analysis (security audit, code map, performance optimization patterns). On a heavily-loaded laptop they defer almost everything; on a fresh-booted machine they're more active.

What we DON'T reach for:

- `autopilot run` (doesn't exist)
- `agent spawn --task` for direct dispatch (CLI never calls `agent_execute`)
- `hive-mind spawn --claude` for autonomous subprocess work (worth a retry post-audit — see audit log; we may have been holding it wrong)
- The `route task --agent` for specialized agents (only knows 8 generic types)

## Audit log

**2026-05-16 — Source-truth audit (3-agent ruflo scout sweep)**

We ran a 3-agent audit pipeline against this page: one agent read the upstream `ruvnet/ruflo` docs tree, one inventoried our claims, one validated against the actual ruflo source. Changes that resulted:

- **TL;DR #1** (`agent spawn --task`) — softened. The CLI persists the task to agent config (we'd said it was "ignored"); it just doesn't call `agent_execute`. Corrected wording, kept the practical conclusion.
- **TL;DR #2** (`autopilot run` doesn't exist) — confirmed verbatim against source. No change to claim; added the upstream-source link.
- **TL;DR #3** (autopilot is Stop-hook driven) — confirmed against source. Added the precise mechanism (`autopilot check` returning `allowStop: false`) + the ADR-072 link.
- **TL;DR #4** (`--dangerously-skip-permissions` doesn't propagate) — **refuted by source**. The CLI does forward the flag. Our original observation may have been a mis-invocation on the outer ruflo command, or [#1780](https://github.com/ruvnet/ruflo/issues/1780) (since fixed). Section "Attempt 4" updated to reflect this is now-uncertain.
- **TL;DR #5** (98 vs 8 types) — partially corrected. The router has exactly 8 types (confirmed); the spawn surface advertises 87 documented types per upstream docs, with 107 `.md` files in the upstream repo (98 in our local install). Rewrote with the corrected numbers.

If you find any of these claims still wrong, please open an issue or a PR against [the source for this page](https://github.com/code-hartle-tech/tools-hartle-tech/blob/develop/docs/external/ruflo/docs/lessons-learned.md).

## Versions

- ruflo `3.7.0-alpha.39` (the latest dist-tag in May 2026)
- claude CLI `2.1.133` (Claude Code)
- macOS Darwin 25.0.0

We'll revisit when ruflo moves off alpha or when its autopilot/hive-mind layer stabilizes.
