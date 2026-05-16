# ruflo — internal notes

Candid version of the public [lessons-learned](/ruflo/docs/lessons-learned). Tailnet-only.

## Sessions where ruflo was active

- **2026-05-15 (DumpSock)** — initial `ruflo init` ran during S01E36 close. Operator ran it; agents from the `.claude/agents/v3/` library committed to the dumpsock repo. No actual swarm work happened that session — just install + first-look at the agent definitions.
- **2026-05-15 → 2026-05-16 (Medusa)** — the deep experiment. Multiple `ruflo init`, `swarm init --v3-mode`, `agent spawn`, `route task`, `autopilot enable`, `hive-mind spawn --claude` attempts. See timeline below.

## Medusa session timeline (the full story)

This is the unfiltered version. Times are approximate, taken from the daemon log timestamps + Claude Code session history.

| Time (UTC) | What happened |
|---|---|
| ~03:50 | `ruflo init --start-all` in `~/Projects/medusa/`. Daemon started PID 25995. Memory init succeeded. |
| ~03:51 | `ruflo agent spawn -t security-auditor --name marauder-binary-analyst --task "..."` registered agent `agent-1778903473061-lrxrh2` in `.claude-flow/agents/store.json`. Status: idle. No dispatch. |
| ~04:05 | `ruflo autopilot enable`. Session `0e3338d1-d48c-4e42-8be1-e9f95ca2c672`. Max iterations 50, timeout 240 min. |
| ~04:11 | One `re-engaging` event in the autopilot log. Iteration 1/50. completed=7, remaining=6 — the "remaining" tasks were leftover team-tasks from earlier Claude Code sessions (NearTrace v9 design tasks, OuiResolver circuit breaker, etc.), NOT the marauder task we'd created. |
| ~04:14 | Two `config-updated` events as we tried to restrict the source list. The autopilot config message claimed it updated, but `sources=team-tasks,swarm-tasks,file-checklist` stayed the default. |
| ~10:30 (next day) | `ruflo hive-mind init -t hierarchical-mesh` → hive `hive-1778923806859`, queen `queen-1778923806859`. |
| ~10:30 | `ruflo hive-mind spawn -n 5 --claude --non-interactive -o "..."` → spawned 5 workers + launched a Claude Code subprocess at `/Users/vz/.local/bin/claude` v2.1.133, session `caf3bc13-16d0-46cc-8faa-de3114606aba`, model `claude-opus-4-7[1m]`. |
| ~10:34 | Subprocess emitted ~40 JSON-stream events: SessionStart hooks, file reads (MISSION.md, design/threat-model.md, etc.), then a Write attempt: `Claude requested permissions to write to /Users/vz/Projects/medusa/research/marauder-deauth-patch-swarm.md, but you haven't granted it yet.` Subprocess exited shortly after. |
| ~10:35 | Re-tried with `--dangerously-skip-permissions` explicitly. Hive launcher accepted the flag, printed config, exited without launching `claude` at all. |
| ~10:40 | Bypassed the hive launcher entirely. `claude --dangerously-skip-permissions --print --output-format stream-json --include-hook-events --verbose < .hive-mind/sessions/hive-mind-prompt-hive-1778923806859.txt`. `permissionMode: bypassPermissions` confirmed in init. Subprocess made 8 tool calls. Then died with no final `result` event. |
| ~11:00 | Switched to Claude Code's native Agent tool with `subagent_type: general-purpose` + named subagents + `run_in_background: true`. **This worked.** 5-agent pipeline produced `research/marauder-deauth-patch-swarm.md`, 31 KB, 5 Mermaid diagrams. |

## Specific gotchas with their first-hand evidence

### "autopilot run" doesn't exist

```bash
$ npx -y -p ruflo -- ruflo autopilot run "task description"
Autopilot — Persistent Swarm Completion
Keeps agents working until ALL tasks are done

  - status    — Show state, iterations, and task progress
  - enable    — Enable persistent completion
  - disable   — Disable re-engagement loop
  - config    — Configure max iterations, timeout, sources
  - reset     — Reset iteration counter and timer
  - log       — View autopilot event log
  - learn     — Discover success patterns
  - history   — Search past completion episodes
  - predict   — Predict optimal next action
  - check     — Run completion check (stop hook)
```

The task string was ignored entirely. Autopilot help printed.

### autopilot's "remaining tasks" picks up cross-project state

`autopilot status` showed remaining task items like:
- `v9.1: Apply detailed spec — tokens, brand, hero, tabs, rows, ring, nav (in_progress)`
- `OuiResolver: circuit breaker for macvendors.com outage (pending)`
- `DeviceRepository.clearAll: surface photo-delete failures (pending)`

These are NearTrace v9 design tasks from earlier Claude Code sessions. They got picked up by the autopilot's `team-tasks` source — which apparently scans Claude Code's project-wide TaskCreate state, NOT just the current project. Result: autopilot prioritized leftover tasks from other projects over our newly-created swarm-task.

### permission propagation bug, specific error

From the subprocess's JSON stream (event 69, line 71 in `/tmp/hive-launch.log`):

```json
{
  "type": "user",
  "message": {
    "role": "user",
    "content": [{
      "type": "tool_result",
      "content": "Claude requested permissions to write to /Users/vz/Projects/medusa/research/marauder-deauth-patch-swarm.md, but you haven't granted it yet.",
      "is_error": true,
      "tool_use_id": "toolu_01T2A2hh2Ze6Bopm6NHLfNba"
    }]
  },
  "session_id": "caf3bc13-16d0-46cc-8faa-de3114606aba"
}
```

The hive-mind launcher's `--dangerously-skip-permissions [default: true]` flag was not propagated to the inner `claude` invocation.

## What we'd change if we owned ruflo

(Wishlist; not blockers for our usage today.)

1. **Make `agent spawn --task` actually dispatch.** Either via auto-creating a swarm-task + assigning it to the agent, or via spawning a Claude Code subprocess against the agent's persona. The current "registered idle forever" behavior surprises every user.
2. **Add a real `autopilot run` subcommand** that takes a task string + queues it + flips autopilot on. The current state where `run` is silently consumed by help text is the worst kind of CLI ambiguity.
3. **Propagate `--dangerously-skip-permissions` through hive-mind spawn.** Or document that you need to set `ANTHROPIC_PERMISSION_MODE=bypass` (or equivalent) in env first.
4. **Unify the `route task --agent` list with the `agent spawn -t` list.** Inconsistency between 8 generic types and 98 specialized types is a confusing trap.
5. **Don't pull cross-project Claude Code TaskCreate state into `team-tasks`** without an explicit per-project scope. Or scope by `${CLAUDE_PROJECT_DIR}` at minimum.

## Cross-references

- Public version: [/ruflo/docs/lessons-learned](/ruflo/docs/lessons-learned)
- The actual swarm-produced artifact that proved the pattern works: [github.com/code-hartle-tech/medusa/blob/develop/research/marauder-deauth-patch-swarm.md](https://github.com/code-hartle-tech/medusa/blob/develop/research/marauder-deauth-patch-swarm.md)
- The RuFlo guidance file that ruflo's own init drops into projects: `~/Projects/<project>/.claude/RUFLO_GUIDANCE.md`
