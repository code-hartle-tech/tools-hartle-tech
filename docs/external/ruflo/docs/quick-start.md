# ruflo — quick start

What we actually do, in order, when we want ruflo on a new project.

## 1. Backup first (we always regret skipping this)

The ruflo init writes to `.claude/`, `.claude-flow/`, `.mcp.json`, and creates a `CLAUDE.md` if one doesn't exist. If your project already has these files, **back them up** before the init.

We use [`claude-backup.py`](https://github.com/code-hartle-tech/claude-bootstrap) for this:

```bash
python3 ~/Projects/claude-bootstrap/claude-backup.py backup ~/Documents/claude-backups
```

That snapshots **all** Claude state on the machine — global `~/.claude/`, project-level `.claude/` dirs, plus every `CLAUDE.md` under `~/Projects/`. The `.cbf` artifact is restorable byte-for-byte if ruflo does something we didn't expect.

## 2. Initialize

```bash
cd ~/Projects/<your-project>
npx -y -p ruflo -- ruflo init
```

The `-y -p ruflo --` form is important — direct `npx ruflo@latest init` failed for us because the latest dist-tag pointed at an alpha version and npm version-resolution refused it. The `-p` form pins the package, then invokes the binary.

After this you'll have:
- `.claude/` — agent definitions + slash commands + helpers + a new `settings.json` (project-level, distinct from `settings.local.json` if you have one)
- `.claude-flow/` — runtime state directory (config, logs, sessions, data)
- `.mcp.json` — project-level MCP server registration, `autoStart: false`
- A `CLAUDE.md` — **only if you didn't already have one**. ruflo respects existing CLAUDE.md.

## 3. Gitignore the runtime state

`.claude-flow/`, `.swarm/`, `.hive-mind/`, `ruvector.db` regenerate on every run. Don't commit them:

```bash
cat >> .gitignore <<'EOF'
.claude-flow/
.swarm/
.hive-mind/
ruvector.db
EOF
```

## 4. Start the daemon (optional)

The daemon is what runs the periodic background workers (map, audit, optimize, consolidate, testgaps). They use your Claude Code headless mode to do LLM work and only run when system resources allow.

```bash
npx -y -p ruflo -- ruflo daemon start
```

You can skip this if you only want the agent definitions for use with Claude Code's Agent tool.

## 5. Initialize a swarm (optional)

```bash
npx -y -p ruflo -- ruflo swarm init --v3-mode --max-agents 15
```

`--v3-mode` opts into the 15-agent hierarchical-mesh topology. The swarm is mostly a coordination record — actual work-dispatch happens via Claude Code's Agent tool with named subagents (see [Lessons learned](./lessons-learned#the-pattern-that-actually-worked)).

## 6. Use it via Claude Code's Agent tool

The actually-working pattern: from inside a Claude Code session in the project, use the Agent tool with `subagent_type` matching one of ruflo's agent personas. **This is what gives you the "specialized expert" behavior.**

In a Claude Code session, you can ask:

> "Use the Task tool with subagent_type matching .claude/agents/security/security-auditor.md to analyze [topic]. Have it write its findings to a file."

The subagent loads the agent persona (which includes pre-hooks for CVE search, OWASP pattern lookup, ReasoningBank memory queries), produces its analysis, and reports back.

For multi-agent pipelines, see [Lessons learned — the pattern that actually worked](./lessons-learned#the-pattern-that-actually-worked).

## What to know about before using

- `ruflo autopilot run` — **does not exist as a subcommand.** Verified in [upstream source](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/autopilot.ts): the registered subcommands are `status / enable / disable / config / reset / log / learn / history / predict / check`. To trigger an iteration manually, use `ruflo autopilot check`.
- `ruflo agent spawn --task "..."` — **the CLI persists `--task` to agent config and calls `agent_spawn`, but never calls `agent_execute`** ([source](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/agent.ts)). So the task IS recorded, but no actual work runs until something downstream picks up the agent (Claude Code's Task tool, an MCP client, etc.). Treat `agent spawn` as a registration call, not a dispatch call.
- `ruflo hive-mind spawn --claude` — **does propagate** `--dangerously-skip-permissions` when you pass it explicitly to the `ruflo` command, and `--no-auto-permissions` is not set ([source](https://github.com/ruvnet/ruflo/blob/main/v3/@claude-flow/cli/src/commands/hive-mind.ts)). Our earlier docs said it didn't propagate; that was likely an incomplete test on our side. If you still hit `permissionMode: default` after passing the flag, check for `--no-auto-permissions` in your config and consider filing an upstream issue with a minimal repro. Note also the unrelated [#1780](https://github.com/ruvnet/ruflo/issues/1780) where `--mcp-config` slurped the prompt — that one was closed 2026-05-06.

## Next

- [Cheatsheet](./cheatsheet) — the commands we actually use
- [Lessons learned](./lessons-learned) — the full story of what bit us
