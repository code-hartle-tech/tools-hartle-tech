# ruflo — lessons learned (the hard way)

A field log from our May 2026 sessions trying to make ruflo do real coordinated work in [Medusa](https://medusa.hartle.tech) and [DumpSock](https://dumpsock.hartle.tech). Documented for the next person (probably us) who hits the same things.

Tested against **ruflo v3.7.0-alpha.39** on macOS.

> **Upstream-tracker policy:** every concrete bug we cite here links to the matching issue on `ruvnet/ruflo` if one exists. If you find a claim getting fixed upstream, please open a PR against [this page](https://github.com/code-hartle-tech/tools-hartle-tech/blob/develop/docs/external/ruflo/docs/lessons-learned.md) so we update our notes — we want to know the moment any of these stops being a real bug.

## TL;DR — five real things

1. **`ruflo agent spawn --task "..."` registers the agent but doesn't dispatch.** The agent sits in status `idle` with `taskCount: 0`. The `--task` flag stores the task string in `config` but no Task entity gets created and no agent execution begins. ↗ upstream: [ruvnet/ruflo#1448](https://github.com/ruvnet/ruflo/issues/1448) — *agent_spawn results not retrievable* (closed 2026-04-02; we observed the underlying behavior again on v3.7.0-alpha.39).
2. **`ruflo autopilot run` is not a real subcommand.** It exists in some docs and examples, but the actual valid subcommands are `status / enable / disable / config / reset / log / learn / history / predict / check`. If you type `autopilot run "..."`, it ignores your task string and prints the help text. ↗ upstream: no matching issue at time of writing; if you hit this, please file one and add the link here.
3. **Autopilot is a Stop-hook nag system, not a background runner.** It re-engages Claude Code when a Stop hook fires; with no active Claude session, the iteration counter stays at 0. ↗ related upstream context: [ruvnet/ruflo#1700](https://github.com/ruvnet/ruflo/issues/1700) — *5 'real-implementations' features broken or cosmetic end-to-end* (closed 2026-05-04; documents the broader pattern of CLI-reports-success-without-doing-work, of which autopilot's no-active-session no-op is a flavor).
4. **`hive-mind spawn --claude` doesn't propagate `--dangerously-skip-permissions`** to the inner `claude` subprocess. The subprocess inherits `permissionMode: default`, then any Write tool call blocks waiting for a permission grant that can't be given non-interactively, and the subprocess dies. ↗ upstream: [ruvnet/ruflo#1780](https://github.com/ruvnet/ruflo/issues/1780) — *hive-mind spawn --claude fails: --mcp-config slurps the prompt (ENAMETOOLONG)* (closed 2026-05-06; root cause is `--mcp-config` slurping the prompt, manifests on our side as the permissions error because the prompt — which should have included the bypass instruction — is consumed as a file path).
5. **The CLI surface is inconsistent** between `agent spawn` (98 specialized agent types from `.claude/agents/v3/*.md`) and `route task --agent` (8 generic types only). Specialized types reachable via spawn aren't reachable via route. ↗ upstream: no matching issue at time of writing; this is more an API-design inconsistency than a "bug" per se.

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

**What went wrong:** the inner `claude` subprocess had `permissionMode: default`, not `bypassPermissions`. The ruflo CLI option `--dangerously-skip-permissions [default: true]` doesn't propagate through to the spawned `claude`. We then re-tried with the flag explicitly passed — the launcher accepted the flag but didn't actually launch `claude` that time (the launch script terminated cleanly after printing the hive config).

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

- **The agent persona library** at `.claude/agents/v3/*.md`. These work as `subagent_type` values for Claude Code's Agent tool. The `security-auditor`, `system-architect`, `researcher`, `reviewer`, `tester` are the ones we reach for most.
- **Vector memory** via `ruvector.db` — useful for cross-session pattern learning when we want it.
- **The daemon's periodic workers** — when system resources let them run, they do useful background analysis (security audit, code map, performance optimization patterns). On a heavily-loaded laptop they defer almost everything; on a fresh-booted machine they're more active.

What we DON'T reach for:

- `autopilot run` (doesn't exist)
- `agent spawn --task` for direct dispatch (doesn't dispatch)
- `hive-mind spawn --claude` for autonomous subprocess work (permission propagation bug)
- The `route task --agent` for specialized agents (only knows 8 generic types)

## Versions

- ruflo `3.7.0-alpha.39` (the latest dist-tag in May 2026)
- claude CLI `2.1.133` (Claude Code)
- macOS Darwin 25.0.0

We'll revisit when ruflo moves off alpha or when its autopilot/hive-mind layer stabilizes.
