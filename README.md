# ProActions Skills

Reusable [Agent Skills](https://agentskills.io/) for authoring and managing **ProActions AI-Kit** configurations — the YAML-based automation framework for [Eidosmedia](https://www.eidosmedia.com/) Swing/Prime CMS.

## Quick Install

Requires [Node.js](https://nodejs.org/) v18+ (for `npx`).

```bash
# Install all skills (auto-detects your AI coding agents)
npx skills add em-al-wi/proactions-skills

# Install a specific skill
npx skills add em-al-wi/proactions-skills --skill proactions-author

# Install globally (available across all projects)
npx skills add em-al-wi/proactions-skills -g
```

> The [`skills` CLI](https://github.com/vercel-labs/skills) automatically detects installed agents (GitHub Copilot, Cursor, Claude Code, Codex, and [40+ others](https://github.com/vercel-labs/skills#supported-agents)) and symlinks the skill into the correct directory.

## Available Skills

| Skill | Description |
|---|---|
| [**proactions-author**](./skills/proactions-author/) | Create, validate, and debug ProActions AI-Kit YAML flow configurations |

## Manual Installation

If you prefer not to use the `skills` CLI, copy the skill folder manually:

### VS Code / GitHub Copilot

```bash
# Project-level (committed with your repo)
cp -r skills/proactions-author .agents/skills/proactions-author

# Global (available across all projects)
cp -r skills/proactions-author ~/.copilot/skills/proactions-author
```

### Claude Code

```bash
cp -r skills/proactions-author .claude/skills/proactions-author
```

### Cursor

```bash
cp -r skills/proactions-author .agents/skills/proactions-author
```

See the [supported agents table](https://github.com/vercel-labs/skills#supported-agents) for other agents' paths.

## Resources

- **ProActions Documentation (Markdown):** [em-al-wi/proactions-docs-md](https://github.com/em-al-wi/proactions-docs-md)
- **ProActions JSON Schema:** [em-al-wi/proactions-schema](https://github.com/em-al-wi/proactions-schema)
- **Agent Skills Spec:** [agentskills.io](https://agentskills.io/)
- **Skills Directory:** [skills.sh](https://skills.sh/)

## License

MIT
