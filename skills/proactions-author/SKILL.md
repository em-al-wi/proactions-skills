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
4. **Does it need user interaction?** — Simple (PROMPT/USER_SELECT) or agentic (`MONITOR_*` + `builtinTools`)?
5. **What is the output target?** — Editor replace, metadata field, notification, or external service?

### 2. Choose Agentic vs Classic Workflow

This is the most important up-front choice. Always offer the user the agentic
path first — it produces better UX, simpler YAML, and fewer brittle failure
modes than a hand-orchestrated step pipeline.

| Style | When to choose | How it looks |
|---|---|---|
| **Agentic** _(prefer)_ | The flow involves analysis + presentation, multiple decisions, or adaptive output. The LLM picks the actions. | Single `HUB_COMPLETION` step with `tools` / `builtinTools` (e.g. `addStatusFeedback`, `addTableFeedback`, `addMetricsFeedback`, `askConfirmation`, MCP tools). The model itself emits monitor feedback and asks the user mid-flow. |
| **Classic** | Deterministic pipelines (validate → call API → write back), event-triggered automations, single-shot transforms. | Linear step-by-step YAML: `GET_*` → `HUB_COMPLETION` (with `response_format`) → `MONITOR_*` / `REPLACE_TEXT` / `SET_METADATA`. |

**Rule of thumb:** if the answer to "would this benefit from the LLM choosing
which tool to call next?" is yes, go agentic. If the YAML is already a tight
linear pipeline, classic is fine.

For full agentic-pattern details — `tools` schemas, `builtinTools` aliases,
`autoDiscoverTools`, FeedbackTools, UserInteractionTools, MCP servers, tool
guidance, error behaviour — read **`docs/documentation/docs/guides/configuration/ai-integration.md`**
in the ai-kit repository (sections "Tool Calling", "Model Context Protocol",
"User Interaction Tools", "Tool Guardrails"). When working outside the
ai-kit repo, the same content lives at
`https://github.com/em-al-wi/proactions-docs-md/blob/main/guides/configuration/ai-integration.md`.

A minimal agentic skeleton:

```yaml
- step: HUB_COMPLETION
  behavior: |
    You are <role>. Use the supplied tools to gather data,
    show progress (addStatusFeedback), display structured results
    (addTableFeedback / addMetricsFeedback / addKeyValueFeedback),
    and ask the user when you need a decision (askConfirmation,
    askSingleChoice). Render long-form summaries as markdown via
    addStatusFeedback.
  instruction: '<concrete task>: {textContent}'
  builtinTools:
    - addStatusFeedback
    - addTableFeedback
    - addMetricsFeedback
    - addKeyValueFeedback
    - askConfirmation
  toolErrorBehavior: once
  maxToolIterations: 8
```

### 3. Select Trigger Integration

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

### 4. Choose the File Structure

Match the file type (and therefore the partial schema) to the **scope of
what the user actually asked for**. Do not over-bundle.

| User asks for… | File type | Schema | Notes |
|---|---|---|---|
| _"build me an action"_, _"a flow that …"_ | `*.ai-kit.action.yaml` | `partial-action.schema.json` | **Default for single actions.** Just `title:` + `flow:` + optional `onError:`. No section/AI_KIT wrapper. |
| _"a section with these N actions"_ | `*.ai-kit.section.yaml` | `partial-section.schema.json` | Only when bundling multiple actions that share `context:` / `imports:`. |
| _"the whole config"_, _"a deployable config"_ | `*.ai-kit.yaml` | `ai-kit.schema.json` | Reach for this only when the user explicitly wants a complete `AI_KIT:` config including `SERVICES:`. |
| Reusable blocks shared across sections | `*.ai-kit.module.yaml` | `partial-blocks.schema.json` | Imported via `imports:` in sections. |
| Service endpoints | `*.ai-kit.services.yaml` | `partial-services.schema.json` | Always Hub — never embed API keys. |
| Slash / one-click / text menu definitions | `*.ai-kit.menu.yaml` | `partial-floatingMenu.schema.json` | Referenced by `flowRef:` from the menu config. |

**Anti-pattern:** wrapping a single requested action in a full
`AI_KIT: SECTIONS: …` config when the user only wanted the action body —
adds noise and pulls in service config the user may not even own.

**Always add the schema comment** on line 1 for IDE validation:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/<schema-file>
```

### 5. Build the Flow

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

### 6. Validate

Two complementary mechanisms — pick what fits the situation:

1. **IDE schema header (default — zero setup, zero approvals).**
   Always add the appropriate `# yaml-language-server: $schema=…` header
   on line 1. VS Code's YAML extension validates in real time as the user
   types — this catches the vast majority of structural mistakes without
   any tooling.

   ```yaml
   # yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/partial-action.schema.json
   ```

2. **CLI script (opt-in — for CI, automated checks, or when you need a
   programmatic green/red signal).** The bundled `scripts/validate-flow.ts`
   validates against the published JSON Schema with Ajv:

   ```bash
   npx tsx validate-flow.ts <your-file.yaml>           # uses bundled schemas
   npx tsx validate-flow.ts --refresh <file.yaml>      # bypass bundle, re-fetch
   npx tsx validate-flow.ts --strict <file.yaml>       # warnings → errors
   npx tsx validate-flow.ts --schema <name> <file.yaml>
   ```

   First run requires `npm install` in `scripts/` (Ajv + yaml + tsx).
   **In the published skill** (installed via `npx skills add em-al-wi/proactions-skills`),
   schemas are bundled in `references/schemas/` at publish time — no network
   fetch is needed. The validator prints the bundle's git sha and age on
   each run; if the bundle is more than 90 days old it prints a hint to
   use `--refresh`.

   **In the source tree of this repo** the bundle is gitignored (see the
   maintainer note about why), so the validator falls back to a one-off
   network fetch from `em-al-wi/proactions-schema/main` and caches it in
   `.schema-cache/` for subsequent runs. Be transparent about the install
   and fetch prompts when running this against a user's project.

**Be aware: the published schema is strict where the runtime is permissive.**
Several step `data` properties (e.g. `MONITOR_TABLE.data` is typed `array`)
will fail schema validation when populated with a `"{{ flowContext.x }}"`
string template, even though the resolver returns a real array at runtime.
That's a schema-side gap, not a YAML bug. When the validator complains
about a string template that resolves to a non-string, the IDE-header
validation is also wrong — but the YAML is still correct.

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

### Prefer MONITOR_* over Modal Output

For any rich textual or structured output, use Flow Monitor steps —
**not** `SHOW_RESPONSE`. The monitor renders inline in the agentic UI;
`SHOW_RESPONSE` is a blocking modal that breaks the flow.

`MONITOR_STATUS.message` is rendered as **GFM markdown by default**
(parsed via `marked` then DOMPurify-sanitised) — so it is the canonical
step for both one-line progress updates _and_ long-form final reports.
Use it for the report, not `SHOW_RESPONSE`.

```yaml
- step: MONITOR_STATUS
  message: 'Analyzing content…'        # one-liner
- step: HUB_COMPLETION
  instruction: '...'
- step: MONITOR_METRICS
  title: 'Quality Scores'
  data:
    readability: '{{ flowContext.object.readability }}'
- step: MONITOR_STATUS
  type: success
  message: |-
    # Final Report
    {{ flowContext.object.markdownReport }}     # full GFM, tables, lists, etc.
```

For the **richest** experience, drive the whole interaction agentically —
let the model invoke `addStatusFeedback`, `addTableFeedback`,
`addMetricsFeedback`, `addKeyValueFeedback`, `askConfirmation`, etc. as
`builtinTools` (see Step 2 above and the AI Integration guide).

### Markdown rendering notes for Flow Monitor output

The monitor pipeline (`marked` + `DOMPurify`, see
`src/aikit/execution/components/monitor-templates.ts`) supports full GFM
including tables, lists, code blocks, blockquotes, and headings.

Inline-HTML tags `<kbd>`, `<mark>`, `<small>`, `<sub>`, `<sup>`, `<ins>`,
`<del>` survive DOMPurify, but the monitor panel **does not ship CSS for
most of them** — on a dark theme they typically render indistinguishable
from surrounding text. **Use emoji + bold for visual differentiation
instead** of relying on those tags:

```markdown
🚫 **BLOCKER** &nbsp;·&nbsp; ⚖️ Press Law — quote attribution missing.
```

### Don't preset model options

Do **not** add `temperature`, `top_p`, `max_tokens`, or other sampling
options under `options:` unless the user explicitly asks for them. Many
models (e.g. `gpt-5` series, `o1`, `o3`) reject unsupported sampling
parameters and the entire completion fails.

```yaml
# ❌ AVOID — silently breaks on models that don't accept temperature
- step: HUB_COMPLETION
  instruction: '...'
  options:
    temperature: 0.2

# ✅ DO — leave the Hub default; suggest in chat that the user can
#       add `options: { temperature: 0.2 }` if their model supports it
- step: HUB_COMPLETION
  instruction: '...'
```

Same rule for `model:` — leave it unset unless the user names a model.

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
