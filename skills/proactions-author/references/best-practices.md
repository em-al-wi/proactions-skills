# ProActions Best Practices

> Reference for the AI agent: best-practice guidance for authoring
> ProActions YAML flows. `SKILL.md` covers the procedure; this file
> expands the rationale and examples.

## Use HUB_COMPLETION as the Default AI Step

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

## Never Expose API Keys in Configuration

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

## Error Handling — Keep It Simple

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

## Avoid Unnecessary SCRIPTING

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

## Select the Right Trigger

> ⚠️ **Swing v6+ deprecation:** the legacy top-level `SLASH_MENU`,
> `ONECLICK_MENU`, and `TEXT_MENU` configs are **deprecated**. New
> configurations should use the per-action `swing:` property documented
> in **`docs/documentation/docs/guides/configuration/swing-integration.md`**
> (`swing.inlineMenu` with `showIn`, `swing.objectAction`,
> `swing.contextMenu`, `swing.onBlockDrop`). The `swing:` approach
> eliminates the need for parallel menu configs and supports conditional
> enablement (`isEnabled`, `isActive`, `allowReadOnly`).

| User intent | v6+ approach (preferred) | Legacy (deprecated v6+) |
|---|---|---|
| Action while typing inline (slash) | `swing.inlineMenu` + `showIn.slashmenu: true` | top-level `SLASH_MENU` |
| Block/paragraph-level action | `swing.inlineMenu` + `showIn.blockmenu: true` | top-level `ONECLICK_MENU` |
| Selection-based action | `swing.inlineMenu` + `showIn.inlinetoolbar: true` | top-level `TEXT_MENU` |
| Document-level / object action | `swing.objectAction` | — |
| Right-click context | `swing.contextMenu` | — |
| Automatic on block drop | `swing.onBlockDrop` | — |
| Automatic on event | action-level `events:` array | — |

For the full `swing:` configuration reference (option fields, `showIn`
source-gate semantics, the `TEXT_MENU` → `swing.inlineMenu` migration
walkthrough, and the `onBlockDrop` payload shape) see
**`docs/documentation/docs/guides/configuration/swing-integration.md`**.

## Prefer MONITOR_* over Modal Output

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
let the model invoke `addFeedback`, `addTableFeedback`,
`addMetricsFeedback`, `addKeyValueFeedback`, `askConfirmation`, etc. as
`builtinTools` (see `SKILL.md` Step 2 and the AI Integration guide).

## Markdown rendering notes for Flow Monitor output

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

## Don't preset model options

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

## Modularize Long Configurations

When a flow exceeds ~15 steps or when multiple actions share logic:

1. Extract shared constants/vars/flows into **block definitions** (action-level `blocks:` or section-level `blocks:`)
2. Create **module files** (`*.ai-kit.module.yaml`) for cross-section sharing
3. Use **`!include`** to split sections into separate files
4. Use **`imports`** to reference module blocks: `{{ imports.alias.CONSTANT }}`

## Variable Syntax

- **Single braces** `{builtinVar}` — built-in document variables (`{textContent}`, `{selectedText}`, `{documentId}`, etc.)
- **Double braces** `{{ flowContext.x }}` — Nunjucks templates for custom flow variables
- **Never mix** — don't use `{{ textContent }}`; use `{textContent}` for built-ins

## Additional Recommendations

- **Always set `context:`** on sections/actions to restrict to relevant editor types
- **Use `hidden: true`** for utility actions that should only be called programmatically
- **Add `description:`** to actions to help users understand what they do in the command palette
- **Use `feedback: true`** on HUB_COMPLETION steps for interactive streaming responses
- **Prefer `response_format: json_object`** when you need structured LLM output to process downstream
- **Use guard clauses** (`END_IF`) at the top of flows to validate preconditions early
- **Name your SET variables descriptively** — `articleSummary` not `tmp1`
- **Test with the validation script** before deploying to CMS
