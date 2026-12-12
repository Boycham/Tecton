# Claude Code setup for this repo

## Installed tools
- **Impeccable** (`.claude/skills/impeccable`): use it for every website change.
- **Ponytail** v5.3.3 (`.claude/skills/ponytail*`, vendored from github.com/DietrichGebert/ponytail at ebd1742, MIT): lazy senior dev mode, keeps diffs small. Vendored as skills (not the plugin) so it also works in cloud project threads, which ignore repo plugins and hooks. `/ponytail lite|full|ultra`, `/ponytail-review`, `/ponytail-audit`, `/ponytail-debt`, `/ponytail-help`. `/ponytail-task-to-pr` pushes and posts on GitHub: run it only when asked by name. Design polish asked for through Impeccable is still in scope, not bloat. To update: copy `skills/*/SKILL.md` from a newer ponytail release.
- **graphify** (`.claude/skills/graphify`, CLI `graphifyy` on PyPI): code knowledge graph. Install the CLI once with `uv tool install graphifyy`. The graph is not committed (`graphify-out/` is git-ignored so it never ships to the live site). If `graphify-out/graph.json` is missing, build it with `graphify update .` (code only, a few seconds, no API key). `/graphify .` also reads the docs and sends them to the model.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
