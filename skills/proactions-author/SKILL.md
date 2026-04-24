---
name: proactions-author
description: 'Create, validate, and debug ProActions AI-Kit YAML flow configurations for Eidosmedia CMS (Swing/Prime). USE FOR: creating YAML flows, building actions with LLM steps, configuring triggers (slash menu, one-click, inline, event-driven), setting up reusable blocks and modules, writing section files, configuring services. Use when: "Create a ProActions flow", "Review my ProActions", "Add an LLM completion step", "Set up reusable blocks", "Write an event-driven action", "YAML validation", "ProActions configuration", "ai-kit.yaml", "flow authoring", "CMS automation".'
argument-hint: 'Describe the flow or action you want to build (e.g. "headline generator with user selection")'
---

# ProActions Author

Build production-ready ProActions AI-Kit YAML configurations for Eidosmedia Swing/Prime CMS.

## When to Use

- Creating a new ProActions YAML flow or action from scratch
- Adding LLM-powered automation to a Swing/Prime CMS workflow
- Configuring triggers (slash menu, one-click menu, inline menu, context menu, events)
- Setting up reusable blocks, module files, or multi-section configurations
- Debugging or refactoring an existing ProActions YAML configuration
- Validating YAML against the ProActions JSON Schema

## Documentation Lookup

Before authoring any flow, **always consult the ProActions documentation** to verify step properties, configuration options, and current best practices.

### Option A — context7 MCP (preferred when available)

If the `context7` MCP server is connected, use it to query the ProActions documentation:

```
use_mcp_tool server_name="context7" tool_name="resolve-library-id" — query: "em-al-wi/proactions-docs-md"
use_mcp_tool server_name="context7" tool_name="get-library-docs" — topic: "<your query>"
```

Typical queries: `"HUB_COMPLETION step"`, `"reusable blocks"`, `"slash menu configuration"`, `"event triggers"`, `"FORM step fields"`, `"variable resolution"`, `"Nunjucks filters"`.

### Option B — Direct Repository

Clone or browse the documentation repository:

- **Docs (Markdown for LLM/RAG):** `https://github.com/em-al-wi/proactions-docs-md`
- **JSON Schema:** `https://github.com/em-al-wi/proactions-schema`

### Option C — Local Reference Files

This skill bundles condensed references for common tasks:

- [Step Quick Reference](./references/step-reference.md) — All steps by category, key properties, built-in variables, Nunjucks filters
- [YAML Patterns](./references/yaml-patterns.md) — Canonical patterns, file hierarchy, trigger integration
- [Schema Selection Guide](./references/schema-guide.md) — Which schema for which file type

**Load these references on-demand** — only when you need to look up a specific step, pattern, or schema.

## Procedure

### 1. Clarify Requirements

Before writing YAML, determine:

1. **What does the action do?** (e.g., "generate headlines", "translate selection", "classify content")
2. **What is the target context?** — `story`, `image`, `gallery`, `dwp`, `report`, `layout`, or `*` (all)
3. **How is it triggered?** — See trigger selection guide below
4. **Does it need user interaction?** — Simple (PROMPT/USER*SELECT) or agentic (MONITOR*\* steps)?
5. **What is the output target?** — Editor replace, metadata field, notification, or external service?

### 2. Select Trigger Integration

| User Intent                          | Trigger Type                        | Configuration                           |
| ------------------------------------ | ----------------------------------- | --------------------------------------- |
| Quick inline action while typing     | **Slash Menu** (`/`)                | `SLASH_MENU` in main config             |
| Action on a specific paragraph/block | **One-Click Menu**                  | `ONECLICK_MENU` + `forElement` filter   |
| Action on selected text              | **Inline Menu** (Swing native)      | `swing.inlineMenu` on action            |
| Object-level action (story, image)   | **Object Action** (Swing native)    | `swing.objectAction` on action          |
| Right-click action                   | **Context Menu** (Swing native)     | `swing.contextMenu` on action           |
| Keyboard-triggered catalog           | **Command Palette** (`Ctrl+K`)      | Default — all non-hidden actions appear |
| Instant no-UI shortcut               | **Instant Action** (`Ctrl+Shift+K`) | `shortcut` key on action                |
| Automatic on event                   | **Event-Driven**                    | `events` array on action                |
| Invoked by another flow              | **Programmatic**                    | `hidden: true` + `CALL_FLOW`            |

### 3. Choose the File Structure

| Scenario                                     | File Type                | Schema                             |
| -------------------------------------------- | ------------------------ | ---------------------------------- |
| Single self-contained config                 | `*.ai-kit.yaml`          | `ai-kit.schema.json`               |
| Standalone section (imported via `!include`) | `*.ai-kit.section.yaml`  | `partial-section.schema.json`      |
| Shared library / reusable blocks             | `*.ai-kit.module.yaml`   | `partial-blocks.schema.json`       |
| Service definitions                          | `*.ai-kit.services.yaml` | `partial-services.schema.json`     |
| Menu definitions                             | `*.ai-kit.menu.yaml`     | `partial-floatingMenu.schema.json` |

**Always add the schema comment** on line 1 for IDE validation:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/<schema-file>
```

### 4. Build the Flow

Follow this general structure:

```yaml
- title: Action Name
  context: story # target editor context
  flow:
    # 1. Guard clauses (END_IF for preconditions)
    # 2. Input gathering (PROMPT, FORM, GET_TEXT_CONTENT)
    # 3. Processing (HUB_COMPLETION, REST, SCRIPTING)
    # 4. Output (REPLACE_TEXT, INSERT_TEXT, SET_METADATA, SHOW_RESPONSE)
  onError:
    - step: SHOW_NOTIFICATION
      notificationType: error
      message: 'Something went wrong: {{ flowContext.error }}'
```

**Step selection priority:**

1. Use a **built-in step** if one exists for the task
2. Use **Nunjucks templates** (`{{ }}`) for data transformation
3. Use **CALL_FLOW** to invoke reusable block flows
4. Use **SCRIPTING** only as a last resort

### 5. Validate

Validate your YAML against the ProActions JSON Schema using the bundled validation script:

```bash
npx tsx validate-flow.ts <your-file.yaml>
```

> **Setup (one-time):** The validation script requires Node.js v18+ and a few npm packages.
> Run `npm install` in the `scripts/` directory (which contains a `package.json`), or install
> manually: `npm install ajv ajv-formats yaml tsx`.
>
> Schemas are automatically fetched from the [published GitHub repository](https://github.com/em-al-wi/proactions-schema)
> and cached locally in `.schema-cache/` for offline use.

The script auto-detects the correct schema and reports both validation errors and best-practice warnings.

**Tip:** If Node.js is not available, add the schema header on line 1 of your YAML file for real-time IDE validation — no script required:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/ai-kit.schema.json
```

## Best Practices

### Use HUB_COMPLETION as the Default AI Step

**Always use `HUB_COMPLETION`** for LLM/AI completion steps unless the user has explicitly requested a direct provider integration.

The Hub middleware provides significant advantages:

- **Centralized API key management** — keys are configured server-side, not in YAML
- **Request routing and load balancing** — the Hub can route to different providers
- **Logging and auditing** — all LLM calls are tracked centrally
- **Model abstraction** — switch models without changing YAML configurations

```yaml
# ✅ CORRECT — use HUB_COMPLETION by default
- step: HUB_COMPLETION
  instruction: 'Summarize this: {textContent}'

# ❌ AVOID — direct provider calls expose keys and bypass Hub features
- step: OPENAI_COMPLETION
  instruction: 'Summarize this: {textContent}'
```

Only use `OPENAI_COMPLETION` or `AZURE_OPENAI_COMPLETION` when the Hub is unavailable or the user explicitly requests direct API access.

### Never Expose API Keys in Configuration

> ⚠️ **Security Warning:** Exposing API keys directly in YAML configuration files is **strongly discouraged**.

API keys in YAML files are visible to anyone with access to the CMS configuration. Instead, use the **Hub middleware** which manages keys centrally on the server side:

```yaml
# ✅ CORRECT — Hub manages API keys server-side
SERVICES:
  HUB:
    endpoint: '{BASE_URL}/swing/proactions'

# ❌ DANGEROUS — never put API keys directly in YAML
SERVICES:
  OPENAI:
    apiKey: 'sk-...'    # DO NOT DO THIS!
```

If direct API access is absolutely required, refer the user to their system administrator to configure keys via secure environment variables or server-side configuration — never hard-code them in YAML files.

### Error Handling — Keep It Simple

❌ **Don't** wrap every step in TRY/catch blocks:

```yaml
# BAD — too verbose, hard to read
- step: TRY
  try:
    - step: HUB_COMPLETION
      instruction: '...'
  catch:
    - step: SHOW_NOTIFICATION
      message: 'Error!'
```

✅ **Do** use action-level `onError`:

```yaml
# GOOD — clean and consistent
- title: My Action
  flow:
    - step: HUB_COMPLETION
      instruction: '...'
  onError:
    - step: SHOW_NOTIFICATION
      notificationType: error
      message: 'Failed: {{ flowContext.error }}'
```

Reserve `TRY` only for cases where you need to handle a specific step's error differently from the rest of the flow.

### Avoid Unnecessary SCRIPTING

❌ **Don't** use SCRIPTING for things built-in steps or Nunjucks can handle:

```yaml
# BAD — SCRIPTING for simple string manipulation
- step: SCRIPTING
  script: |
    const text = context.flowContext.text;
    context.flowContext.text = text.toUpperCase();
```

✅ **Do** use Nunjucks filters:

```yaml
# GOOD — use built-in filter
- step: SET
  processedText: '{{ flowContext.text | upper }}'
```

SCRIPTING is appropriate when you need: complex JSON transformations, DOM manipulation, regex operations that exceed Nunjucks capability, or algorithmic logic.

### Select the Right Trigger

- **Slash menu** → for actions the user invokes _while typing_ inline (e.g., "AI complete paragraph")
- **One-click menu** → for block/paragraph-level actions (e.g., "rephrase this paragraph", "translate block")
- **Inline menu** → for selection-based actions (requires selected text)
- **Object action** → for document-level operations (e.g., "generate all metadata")
- **Event-driven** → for automatic actions (e.g., "auto-tag on save")

### Prefer MONITOR\_\* for Agentic Workflows

When building multi-step workflows where the user needs visibility into progress or must make decisions mid-flow, use the Flow Monitor steps:

```yaml
- step: MONITOR_STATUS
  message: 'Analyzing content...'
- step: HUB_COMPLETION
  instruction: '...'
- step: MONITOR_KEYVALUE
  title: 'Results'
  data:
    Score: '{{ flowContext.object.score }}'
- step: MONITOR_CONFIRM
  message: 'Apply changes?'
```

This gives users a rich, interactive experience instead of modal popups.

### Modularize Long Configurations

When a flow exceeds ~15 steps or when multiple actions share logic:

1. Extract shared constants/vars/flows into **block definitions** (action-level `blocks:` or section-level `blocks:`)
2. Create **module files** (`*.ai-kit.module.yaml`) for cross-section sharing
3. Use **`!include`** to split sections into separate files
4. Use **`imports`** to reference module blocks: `{{ imports.alias.CONSTANT }}`

### Variable Syntax

- **Single braces** `{builtinVar}` — built-in document variables (`{textContent}`, `{selectedText}`, `{documentId}`, etc.)
- **Double braces** `{{ flowContext.x }}` — Nunjucks templates for custom flow variables
- **Never mix** — don't use `{{ textContent }}`; use `{textContent}` for built-ins

### Additional Recommendations

- **Always set `context:`** on sections/actions to restrict to relevant editor types
- **Use `hidden: true`** for utility actions that should only be called programmatically
- **Add `description:`** to actions to help users understand what they do in the command palette
- **Use `feedback: true`** on HUB_COMPLETION steps for interactive streaming responses
- **Prefer `response_format: json_object`** when you need structured LLM output to process downstream
- **Use guard clauses** (`END_IF`) at the top of flows to validate preconditions early
- **Name your SET variables descriptively** — `articleSummary` not `tmp1`
- **Test with the validation script** before deploying to CMS

## YAML Hierarchy Quick Reference

```
AI_KIT:
  SERVICES:         # API endpoints (use HUB — never expose API keys!)
    HUB: { endpoint }
  BLOCKS?:          # Root-level reusable blocks (scope: global.*)
    constants: {}
    vars: {}
    flows: {}
    scripts: {}
  TEMPLATES?: {}    # Named template flows
  SLASH_MENU?: {}   # Slash command menu definitions
  ONECLICK_MENU?: {} # One-click paragraph menu definitions
  TEXT_MENU?: {}    # Text selection menu definitions
  SECTIONS:         # Array of content sections
    - section: Name
      context: story|image|*
      blocks?: {}   # Section-level blocks (scope: section.*)
      imports?: []  # Module imports (scope: imports.alias.*)
      actions:
        - title: Action Name
          id?: string         # For menu flowRef references
          hidden?: boolean    # Hide from command palette
          context?: string    # Override section context
          shortcut?: string   # Keyboard shortcut
          events?: []         # Event triggers
          swing?: {}          # Native Swing integration
          blocks?: {}         # Action-level blocks (scope: local.*)
          flow:               # Array of steps
            - step: STEP_NAME
              # ...step properties
          onError?: []        # Error handler flow
```

```

```
