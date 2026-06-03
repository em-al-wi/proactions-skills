# ProActions Author — Agent Skill

A coding agent skill that helps create, validate, and debug **ProActions AI-Kit YAML** flow configurations for Eidosmedia Swing/Prime CMS.

Works with **GitHub Copilot, Cursor, Claude Code, Codex**, and [40+ other agents](https://github.com/vercel-labs/skills#supported-agents).

## Install

```bash
npx skills add em-al-wi/proactions-skills --skill proactions-author
```

Or install globally (available across all projects):

```bash
npx skills add em-al-wi/proactions-skills --skill proactions-author -g
```

> The [`skills` CLI](https://github.com/vercel-labs/skills) auto-detects your installed agents and places the skill in the correct directory.

## What It Does

When activated, this skill teaches your AI coding agent how to:

- **Author** production-ready ProActions YAML flows from natural language descriptions
- **Select** the right steps, triggers, and file structures for any CMS automation task
- **Validate** YAML against the published JSON Schema with best-practice checks
- **Debug** existing configurations by cross-referencing step properties and patterns

## Validation Script (optional)

The skill includes a standalone YAML validation script. To use it:

1. Ensure **Node.js v18+** is installed
2. Install dependencies:

   ```bash
   cd <skill-location>/proactions-author/scripts
   npm install
   ```

3. Validate any YAML file:

   ```bash
   npx tsx validate-flow.ts path/to/your-config.ai-kit.yaml
   ```

   Options:

   - `--strict` — treat best-practice warnings as errors
   - `--refresh` — bypass bundled & cached schemas; re-fetch from GitHub
   - `--schema <name>` — force a specific schema (e.g. `partial-section.schema.json`)

   The published skill ships a frozen schema bundle in `references/schemas/`
   for offline use. When no bundle is available (e.g. the source tree of
   this repo, where the bundle is gitignored), the validator falls back
   to a network fetch from
   [em-al-wi/proactions-schema](https://github.com/em-al-wi/proactions-schema)
   and caches it under `scripts/.schema-cache/` for subsequent runs.

> **No Node.js?** Add the schema header on line 1 of your YAML file for real-time IDE validation:
>
> ```yaml
> # yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/ai-kit.schema.json
> ```

## Folder Structure

```
proactions-author/
├── SKILL.md                          # Main skill file (loaded by the agent)
├── README.md                         # This file
├── references/
│   ├── step-reference.md             # All steps, built-in variables, Nunjucks filters
│   ├── yaml-patterns.md              # Canonical YAML patterns and file hierarchy
│   └── schema-guide.md               # Schema selection heuristics
└── scripts/
    ├── validate-flow.ts              # Standalone YAML validation script
    ├── package.json                  # npm dependencies for the validation script
    └── .gitignore                    # Ignores node_modules/ and .schema-cache/
```

## Resources

- **Documentation (Markdown / RAG):** [em-al-wi/proactions-docs-md](https://github.com/em-al-wi/proactions-docs-md)
- **JSON Schema:** [em-al-wi/proactions-schema](https://github.com/em-al-wi/proactions-schema)
- **Agent Skills Spec:** [agentskills.io](https://agentskills.io/)

## Requirements

- Any [supported AI coding agent](https://github.com/vercel-labs/skills#supported-agents)
- **Node.js v18+** (only for the validation script — not required for the skill itself)
