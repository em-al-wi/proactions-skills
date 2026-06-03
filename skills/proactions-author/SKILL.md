---
name: proactions-author
description: 'Create, validate, and debug ProActions AI-Kit YAML flow configurations for Eidosmedia CMS (Swing/Prime/Neon). Use when the user asks to create a ProActions flow, add an LLM completion step, configure triggers (slash menu, one-click, inline, event-driven), set up reusable blocks or modules, write a section file, validate YAML, or mentions "ai-kit.yaml", "ProActions configuration", "flow authoring", or "CMS automation".'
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
| **Agentic** _(prefer)_ | The flow involves analysis + presentation, multiple decisions, or adaptive output. The LLM picks the actions. | Single `HUB_COMPLETION` step with `tools` / `builtinTools` (e.g. `addFeedback`, `addTableFeedback`, `addMetricsFeedback`, `askConfirmation`, MCP tools). The model itself emits monitor feedback and asks the user mid-flow. |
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
    show progress (addFeedback), display structured results
    (addTableFeedback / addMetricsFeedback / addKeyValueFeedback),
    and ask the user when you need a decision (askConfirmation,
    askSingleChoice). Render long-form summaries as markdown via
    addFeedback.
  instruction: '<concrete task>: {textContent}'
  builtinTools:
    - addFeedback
    - addTableFeedback
    - addMetricsFeedback
    - addKeyValueFeedback
    - askConfirmation
  toolErrorBehavior: once
  maxToolIterations: 8
```

### 3. Select Trigger Integration

> ⚠️ **Swing v6+:** the legacy top-level `SLASH_MENU`, `ONECLICK_MENU`,
> and `TEXT_MENU` configs are deprecated. Prefer the per-action
> `swing:` property — see
> **`docs/documentation/docs/guides/configuration/swing-integration.md`**
> for the full reference (option fields, `showIn` source-gate, migration
> walkthrough).

| User Intent                          | Trigger Type                        | Configuration                           |
| ------------------------------------ | ----------------------------------- | --------------------------------------- |
| Action while typing inline (slash)   | **Slash menu**                      | `swing.inlineMenu` + `showIn.slashmenu: true`. Legacy `SLASH_MENU` deprecated v6+. |
| Action on a paragraph/block          | **Block / one-click menu**          | `swing.inlineMenu` + `showIn.blockmenu: true`. Legacy `ONECLICK_MENU` deprecated v6+. |
| Action on selected text              | **Inline toolbar**                  | `swing.inlineMenu` + `showIn.inlinetoolbar: true`. Legacy `TEXT_MENU` deprecated v6+. |
| Object-level action (story, image)   | **Object action**                   | `swing.objectAction` on action          |
| Right-click action                   | **Context menu**                    | `swing.contextMenu` on action           |
| Block dropped in editor              | **Block drop**                      | `swing.onBlockDrop` on action           |
| Keyboard-triggered catalog           | **Command palette** (`Ctrl+K`)      | Default — all non-hidden actions appear |
| Instant no-UI shortcut               | **Instant action** (`Ctrl+Shift+K`) | `shortcut` key on action                |
| Automatic on event                   | **Event-driven**                    | `events` array on action                |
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
   programmatic green/red signal).** Bundled `scripts/validate-flow.ts`
   validates against the published JSON Schema with Ajv:

   ```bash
   npx tsx validate-flow.ts <your-file.yaml>
   npx tsx validate-flow.ts --refresh <file.yaml>      # re-fetch schemas
   npx tsx validate-flow.ts --strict <file.yaml>       # warnings → errors
   npx tsx validate-flow.ts --schema <name> <file.yaml>
   ```

   First run requires `npm install` in `scripts/`. Schema-bundle
   internals (publish flow, source-tree fallbacks, manifest fields) are
   in [schema-guide.md](./references/schema-guide.md#how-the-bundle-works).
   Be transparent about the install and fetch prompts when running this
   against a user's project.

**Be aware: the published schema is strict where the runtime is permissive.**
Several step `data` properties (e.g. `MONITOR_TABLE.data` is typed `array`)
will fail schema validation when populated with a `"{{ flowContext.x }}"`
string template, even though the resolver returns a real array at runtime.
That's a schema-side gap, not a YAML bug. When the validator complains
about a string template that resolves to a non-string, the IDE-header
validation is also wrong — but the YAML is still correct.

## Best Practices

See [best-practices.md](./references/best-practices.md) — HUB defaults,
API-key safety, error handling (`onError` over `TRY`), `MONITOR_*` over
modal output, model-options gotcha, modularization, variable syntax, and
additional recommendations.

## YAML Hierarchy

See [YAML Hierarchy Quick Reference](./references/yaml-patterns.md#yaml-hierarchy-quick-reference)
in `yaml-patterns.md` for the canonical `AI_KIT:` tree.
