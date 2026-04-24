# Schema Selection Guide

> Reference for the validation script and agent: how to pick the right schema.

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
