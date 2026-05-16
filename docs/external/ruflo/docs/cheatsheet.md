# ruflo — cheatsheet

Our distilled command reference. Curated to the ~20 commands we actually use, with the gotchas we hit inline.

## Install + bootstrap

| Command | What it does | Gotcha |
|---|---|---|
| `npx -y -p ruflo -- ruflo init` | First-time install in current dir | Use `-y -p ruflo --` form; `npx ruflo@latest init` fails when latest is alpha-tagged |
| `npx -y -p ruflo -- ruflo init --force` | Re-initialize (overwrites config) | Will clobber `.claude/settings.json` if you've customized it |
| `npx -y -p ruflo -- ruflo init --start-all` | Init + start daemon + memory init | Convenience for fresh projects |
| `npx -y -p ruflo -- ruflo cleanup` | Remove ruflo artifacts | Useful when un-installing |

## Daemon

| Command | What it does |
|---|---|
| `npx -y -p ruflo -- ruflo daemon start` | Start the background worker daemon |
| `npx -y -p ruflo -- ruflo daemon stop` | Stop it |
| `npx -y -p ruflo -- ruflo daemon status` | Show daemon health + worker pool |

The daemon's worker pool runs periodic tasks (map, audit, optimize, consolidate, testgaps). Watch out: workers DEFER when CPU load > 6.4 or free memory < 5%. On a loaded macbook they may not run at all.

## Memory

| Command | What it does |
|---|---|
| `npx -y -p ruflo -- ruflo memory init` | Initialize the SQLite + vector backend |
| `npx -y -p ruflo -- ruflo memory store -k "key" -v "value"` | Store a key/value |
| `npx -y -p ruflo -- ruflo memory search -q "query"` | Semantic search |
| `npx -y -p ruflo -- ruflo memory list` | List entries |
| `npx -y -p ruflo -- ruflo memory stats` | Stats: backend, entries, size, cache-hit rate |

## Swarm + agents (the parts we use)

| Command | What it does | Gotcha |
|---|---|---|
| `npx -y -p ruflo -- ruflo swarm init --v3-mode --max-agents 15` | Init 15-agent hierarchical-mesh swarm | This is a coordination record only; actual work happens through Claude Code's Agent tool |
| `npx -y -p ruflo -- ruflo agent list` | List registered agents | Status `idle` means registered-not-dispatched |
| `npx -y -p ruflo -- ruflo agent spawn -t security-auditor --name auditor1` | Register an agent | `--task "..."` stores the task but does NOT trigger dispatch (upstream: [#1448](https://github.com/ruvnet/ruflo/issues/1448)) |
| `npx -y -p ruflo -- ruflo agent stop <agent-id>` | Remove an agent |

**Important**: the agents listed are in a registry. They don't actually do work until Claude Code's Agent tool is used with one of their personas as `subagent_type`. See [Lessons learned](./lessons-learned#the-pattern-that-actually-worked).

## Routing (Q-learning router)

| Command | What it does | Gotcha |
|---|---|---|
| `npx -y -p ruflo -- ruflo route task "describe task"` | Pick best agent for a task | Router knows only 8 generic types (coder, tester, reviewer, architect, researcher, optimizer, debugger, documenter); the v3/* specialized types aren't reachable through `route` |
| `npx -y -p ruflo -- ruflo route list-agents` | List the 8 router-known types |

The CLI inconsistency: `agent spawn -t <type>` accepts all 98 specialized types from `.claude/agents/<category>/`, but `route task --agent <type>` only routes to 8 generic ones. Use the spawn list if you need a specialized agent.

## Hive-mind

| Command | What it does | Gotcha |
|---|---|---|
| `npx -y -p ruflo -- ruflo hive-mind init -t hierarchical-mesh` | Init a hive with a queen agent |
| `npx -y -p ruflo -- ruflo hive-mind spawn -n 5` | Spawn 5 worker agents into the hive |
| `npx -y -p ruflo -- ruflo hive-mind spawn --claude -o "objective"` | Launch a Claude Code subprocess with the queen prompt | `--dangerously-skip-permissions` default-true does NOT propagate to the inner `claude` process; Write tool will be permission-gated. Pass the flag explicitly OR avoid this path. (upstream root cause: [#1780](https://github.com/ruvnet/ruflo/issues/1780) — `--mcp-config` slurps the prompt) |
| `npx -y -p ruflo -- ruflo hive-mind status` | Show hive state |

The hive-mind queen prompt gets saved to `.hive-mind/sessions/hive-mind-prompt-<id>.txt`. You can read it to see what RuFlo is asking the subprocess to do.

## Tasks

| Command | What it does | Gotcha |
|---|---|---|
| `npx -y -p ruflo -- ruflo task list` | List swarm-tasks | Empty unless you've created some |
| `npx -y -p ruflo -- ruflo task create -t research -d "..." -p high` | Create a task | Creates entry in swarm-tasks; autopilot can pick it up |
| `npx -y -p ruflo -- ruflo task cancel <id>` | Cancel a task |

## Autopilot

| Command | What it does | Gotcha |
|---|---|---|
| `npx -y -p ruflo -- ruflo autopilot status` | Show autopilot state, iterations, task progress |
| `npx -y -p ruflo -- ruflo autopilot enable` | Enable persistent-completion mode |
| `npx -y -p ruflo -- ruflo autopilot disable` | Disable |
| `npx -y -p ruflo -- ruflo autopilot config --task-sources swarm-tasks` | Restrict sources | Source filtering is finicky; the message may say config-updated but the list stays at the default |
| `npx -y -p ruflo -- ruflo autopilot log` | View autopilot event log |
| `npx -y -p ruflo -- ruflo autopilot check` | Manually trigger the completion check |
| `npx -y -p ruflo -- ruflo autopilot reset` | Reset iteration counter + timer |

**Critical gotcha**: there is **no `autopilot run` subcommand**, despite some docs implying it. If you type `ruflo autopilot run "task"`, it prints the autopilot help text and ignores your task string. Use `task create` to queue a task, then `autopilot enable` to activate the loop. (No matching upstream issue at time of writing; please file one + link from here if you do.)

**Second critical gotcha**: autopilot is a Stop-hook nag system. It does not background-iterate on its own; it forces an active Claude Code session to keep working when a Stop hook fires. With no active Claude session, the iteration counter stays at 0. (Related upstream context: [ruvnet/ruflo#1700](https://github.com/ruvnet/ruflo/issues/1700) — broader pattern of CLI-reports-success-without-doing-work.)

## Status + diagnostics

| Command | What it does |
|---|---|
| `npx -y -p ruflo -- ruflo status` | High-level system status |
| `npx -y -p ruflo -- ruflo doctor` | Diagnostics |
| `npx -y -p ruflo -- ruflo doctor --fix` | Diagnostics + auto-remediation |
| `npx -y -p ruflo -- ruflo process` | Background process management |

## When to use what (decision tree)

```
You want…                       →  Use this
─────────────────────────────────────────────────────────
A specialized agent persona for ONE task
                                →  Claude Code Agent tool with
                                   subagent_type matching one of
                                   ruflo's .claude/agents/v3/*.md

Multi-agent pipeline with hand-offs
                                →  Claude Code Agent tool, named
                                   subagents, manual orchestration
                                   from the parent session
                                   (SendMessage doesn't propagate)

Background workers (audit / optimize / map / etc.)
                                →  ruflo daemon start (if system
                                   resources allow them to run)

Vector memory for cross-session learning
                                →  ruflo memory store / search

Direct subprocess work via the hive-mind launcher
                                →  Avoid for now (permissions
                                   issue, see Lessons learned)

Autopilot for nag-keep-working-until-done
                                →  ruflo autopilot enable
                                   (only useful with active Claude
                                   session in the project)
```

## What to read next

- [Lessons learned](./lessons-learned) for why several of these gotchas exist
- [Quick start](./quick-start) for the install flow
