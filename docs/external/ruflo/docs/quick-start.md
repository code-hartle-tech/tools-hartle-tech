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

> "Use the Task tool with subagent_type matching .claude/agents/v3/security-auditor.md to analyze [topic]. Have it write its findings to a file."

The subagent loads the agent persona (which includes pre-hooks for CVE search, OWASP pattern lookup, ReasoningBank memory queries), produces its analysis, and reports back.

For multi-agent pipelines, see [Lessons learned — the pattern that actually worked](./lessons-learned#the-pattern-that-actually-worked).

## What to skip until you've used it

- `ruflo autopilot run` — there's no `run` subcommand. The valid subcommands are `status / enable / disable / config / reset / log / learn / history / predict / check`.
- `ruflo agent spawn --task "..."` — registers the agent but the task stays unassigned and the agent stays idle.
- `ruflo hive-mind spawn --claude` — launches a Claude Code subprocess but `--dangerously-skip-permissions` doesn't propagate; the subprocess gets `permissionMode: default` and Write operations get blocked.

These features exist but didn't reliably produce work for us in May 2026 on `ruflo@3.7.0-alpha.39`. Your mileage may vary; we revisit when versions move.

## Next

- [Cheatsheet](./cheatsheet) — the commands we actually use
- [Lessons learned](./lessons-learned) — the full story of what bit us
