# Schema Selection Guide

> Reference for the validation script and agent: how to pick the right schema.

## Quick decision tree

1. User asked for **"an action" / "a flow" / "a single thing the editor invokes"**
   → `*.ai-kit.action.yaml` + `partial-action.schema.json`. **Default for single requests.**
2. User asked for **a section bundling multiple related actions**
   → `*.ai-kit.section.yaml` + `partial-section.schema.json`.
3. User asked for **the full deployable config** (with `AI_KIT:`, services, menus)
   → `*.ai-kit.yaml` + `ai-kit.schema.json`.
4. Reusable blocks shared across files → `*.ai-kit.module.yaml`.
5. Service definitions / menu definitions → matching `*.ai-kit.services.yaml` / `*.ai-kit.menu.yaml`.

**Anti-pattern:** scaffolding a full `AI_KIT: SECTIONS: [...]` config when
the user only wanted the action — it adds noise and drags in service
config the user may not own.

## Schema Files

| Schema | File Pattern | Use When |
|---|---|---|
| `ai-kit.schema.json` | `*.ai-kit.yaml` | Full config with `AI_KIT:` root key |
| `partial-section.schema.json` | `*.ai-kit.section.yaml` | Standalone section with `section:` + `actions:` |
| `partial-action.schema.json` | `*.ai-kit.action.yaml` | Standalone action with `title:` + `flow:` |
| `partial-step.schema.json` | `*.ai-kit.step.yaml` | Single step definition |
| `partial-services.schema.json` | `*.ai-kit.services.yaml` | Service configurations |
| `partial-blocks.schema.json` | `*.ai-kit.module.yaml` | Reusable block modules |
| `partial-floatingMenu.schema.json` | `*.ai-kit.menu.yaml` | Slash/OneClick/Text menus |
| `partial-templates.schema.json` | `*.ai-kit.template.yaml` | Named template flows |
| `partial-monitor.schema.json` | — | Monitor panel configuration |
| `partial-step.form.schema.json` | — | FORM step field definitions (sub-schema) |
| `partial-builtin-tools.schema.json` | — | AI tool declarations (sub-schema) |

## Schema Source

- **GitHub repository:** `https://github.com/em-al-wi/proactions-schema`
- **Raw URL base:** `https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/`
- **Local (in ai-kit repo):** `docs/schema/src/`

## YAML Language Server Integration

Add this header to enable schema validation in VS Code:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/ai-kit.schema.json
```

Or for partial schemas:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/partial-section.schema.json
```

## Detection Heuristics (used by validate-flow.ts)

1. Has `AI_KIT:` root key → `ai-kit.schema.json`
2. Has `section:` + `actions:` → `partial-section.schema.json`
3. Has `title:` + `flow:` → `partial-action.schema.json`
4. Has `step:` → `partial-step.schema.json`
5. Has `constants:`/`vars:`/`flows:`/`scripts:` → `partial-blocks.schema.json`
6. Has dict with `items:` arrays → `partial-floatingMenu.schema.json`
7. Has dict with `endpoint:`/`apiKey:` → `partial-services.schema.json`
8. Fallback → `ai-kit.schema.json`

## How the Bundle Works

The published skill ships with a frozen snapshot of the canonical schemas
inside `references/schemas/`. This eliminates the network-fetch prompt
when users run the validator inside restricted environments, and pins
the validator to the same schema version users have deployed in their
CMS.

### Lookup order (in `validate-flow.ts`)

1. `--refresh` flag → skip caches, fetch from network.
2. `references/schemas/<name>` → **the bundle** (preferred).
3. `scripts/.schema-cache/<name>` → legacy on-disk cache from prior
   network fetches.
4. Network fetch from `raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/`.

### The manifest

`references/schemas/.bundle-manifest.json` is written at publish time
and read by the validator on each run:

```json
{
  "source": "git@em-github.com:em-al-wi/proactions-schema.git",
  "ref": "main",
  "sha": "48c2cad...",
  "bundledAt": "2026-04-30T12:00:00Z",
  "skillVersion": "1.3.0"
}
```

The validator prints the short sha and the bundle age on each run, and
appends `⚠️  consider --refresh` once the bundle is older than 90 days.

### Source tree vs published skill

| | Source repo (this one) | Published skill (`em-al-wi/proactions-skills`) |
|---|---|---|
| `references/schemas/` | **gitignored, empty** | committed, populated by `publish-skills.sh` |
| Schema source for validator | network fetch from `proactions-schema/main` | bundled JSON files |
| Why | `docs/schema/src/` here is unpublished WIP | bundled snapshot matches deployed schemas |

This split is intentional: shipping the source-tree schemas to users
would publish unreleased changes. The bundle is regenerated from the
canonical schema repo each time `publish-skills.sh` runs.

### `--next` (pre-release) editions

`publish-skills.sh --next` mirrors `publish-schemas.sh --next`: it
publishes to `proactions-skills-next` and bundles from
`proactions-schema-next`. Use this when you want to test agent behaviour
against an upcoming schema change before it ships to the main edition.
