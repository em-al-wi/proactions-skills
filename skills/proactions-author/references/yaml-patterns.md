# ProActions YAML Structure & Patterns

> Reference for the AI agent: canonical patterns for ProActions YAML flow authoring.

## File Hierarchy

```
/SysConfig/
├── pro-actions.ai-kit.yaml               ← Main entry point (full AI_KIT config)
└── ProActions/
    ├── services.ai-kit.services.yaml      ← Service configs (!include)
    ├── slash.ai-kit.menu.yaml             ← Slash menu (!include)
    ├── oneclick.ai-kit.menu.yaml          ← One-click menu (!include)
    ├── lib/
    │   ├── common.ai-kit.module.yaml      ← Shared reusable blocks
    │   └── prompts.ai-kit.module.yaml     ← Shared prompt templates
    └── sections/
        ├── headlines.ai-kit.section.yaml
        └── translation.ai-kit.section.yaml
```

## Minimal Full Config

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/ai-kit.schema.json
AI_KIT:
  SERVICES:
    HUB:
      endpoint: '{BASE_URL}/swing/proactions'

  SECTIONS:
    - section: My Section
      actions:
        - title: My Action
          flow:
            - step: HUB_COMPLETION
              instruction: 'Help with: {textContent}'
            - step: SHOW_RESPONSE
```

## Minimal Section File

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/partial-section.schema.json
section: Headlines
context: story
actions:
  - title: Generate Headline
    flow:
      - step: HUB_COMPLETION
        instruction: 'Suggest headline for: {textContent}'
      - step: REPLACE_TEXT
        at: XPATH
        xpath: '/doc/story/grouphead/headline/p'
```

## Minimal Action-Only File (preferred when the user asks for a single action)

When the user requests "an action" or "a flow" rather than "a section" or
"a config", produce a `*.ai-kit.action.yaml` file validated against
`partial-action.schema.json`. No `section:` / `AI_KIT:` wrapper — just
the action body. The user can drop it into any section or include it
from their main config.

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/partial-action.schema.json
title: Generate Headline
id: proactions.headlines.generate
context: story
description: Suggest a headline for the current article.
flow:
  - step: HUB_COMPLETION
    instruction: 'Suggest a headline for: {textContent}'
  - step: REPLACE_TEXT
    at: XPATH
    xpath: '/doc/story/grouphead/headline/p'
onError:
  - step: SHOW_NOTIFICATION
    notificationType: error
    message: 'Headline generation failed: {{ flowContext.error }}'
```

## Common Action Patterns

### Pattern: Generate → Replace

```yaml
- title: Generate Headline
  flow:
    - step: HUB_COMPLETION
      instruction: 'Generate a headline for: {textContent}'
    - step: REPLACE_TEXT
      at: XPATH
      xpath: '/doc/story/grouphead/headline/p'
```

### Pattern: Generate → User Select → Replace

```yaml
- title: Suggest Headlines
  flow:
    - step: HUB_COMPLETION
      instruction: 'Suggest 5 headline options for: {textContent}'
      response_format: list
    - step: USER_SELECT
      promptText: 'Choose a headline:'
    - step: REPLACE_TEXT
      at: XPATH
      xpath: '/doc/story/grouphead/headline/p'
```

### Pattern: User Input → LLM → Insert

```yaml
- title: Custom Prompt...
  flow:
    - step: USER_PROMPT
      promptText: 'Enter your instruction:'
    - step: HUB_COMPLETION
      instruction: '{{ flowContext.text }}'
    - step: INSERT_TEXT
      at: CURSOR
```

### Pattern: Selection → LLM → Replace Selection

```yaml
- title: Rephrase Selection
  flow:
    - step: END_IF
      condition: '{{ not client.isTextSelected() }}'
      notification:
        type: warning
        message: 'Please select text first.'
    - step: HUB_COMPLETION
      instruction: 'Rephrase this text: {selectedText}'
    - step: REPLACE_TEXT
      at: SELECTION
```

### Pattern: REST API → Process → Display

```yaml
- title: Fetch Weather
  flow:
    - step: REST
      url: 'https://api.example.com/weather?city={{ flowContext.city }}'
      method: GET
    - step: PARSE_JSON
    - step: SET
      temperature: '{{ flowContext.object.main.temp }}'
      description: '{{ flowContext.object.weather[0].description }}'
    - step: SHOW_NOTIFICATION
      message: 'Weather: {{ flowContext.temperature }}°C, {{ flowContext.description }}'
```

### Pattern: Classic linear-flow with structured monitor output

A deterministic pipeline where the YAML decides what each step does.
Use this for single-shot transforms, event-driven automations, or when
the flow is genuinely linear.

```yaml
- title: Content Analysis
  flow:
    - step: MONITOR_STATUS
      message: 'Analyzing article…'
    - step: HUB_COMPLETION
      instruction: 'Analyze this article for quality metrics. Return JSON with keys: readability, seo_score, word_count, suggestions. Article: {textContent}'
      response_format: json_object
    - step: MONITOR_KEYVALUE
      title: 'Quality Metrics'
      data:
        Readability: '{{ flowContext.object.readability }}'
        SEO Score: '{{ flowContext.object.seo_score }}'
        Word Count: '{{ flowContext.object.word_count }}'
    - step: MONITOR_CONFIRM
      message: 'Apply AI suggestions to improve the article?'
    - step: IF
      condition: '{{ flowContext.confirmed }}'
      then:
        - step: HUB_COMPLETION
          instruction: 'Improve this article based on suggestions: {{ flowContext.object.suggestions | json }}. Article: {textContent}'
        - step: MONITOR_STATUS
          message: 'Article improved!'
```

### Pattern: Agentic workflow (preferred when the LLM should drive)

Single `HUB_COMPLETION` step; the model uses `builtinTools` to emit
monitor feedback, ask the user mid-flow, and decide what to do next.
YAML stays compact; behaviour adapts to the actual content. See the
ai-kit AI Integration guide (`docs/documentation/docs/guides/configuration/ai-integration.md`)
for the full tool catalogue.

```yaml
- title: Content Analysis
  flow:
    - step: HUB_COMPLETION
      behavior: |
        You are a content-quality reviewer. Use the supplied tools:
          - addFeedback to narrate progress
          - addMetricsFeedback to display the scorecard
          - addKeyValueFeedback for the verdict
          - askConfirmation to ask the user before applying fixes
        Render the final summary as a markdown report via
        addFeedback (type: success).
      instruction: 'Review and improve: {textContent}'
      builtinTools:
        - addFeedback
        - addMetricsFeedback
        - addKeyValueFeedback
        - askConfirmation
      toolErrorBehavior: once
      maxToolIterations: 8
```

### Pattern: LLM-rendered markdown report

When you already have a structured-JSON `HUB_COMPLETION` (classic
pipeline), have the LLM also produce a `markdownReport: <string>` field
in the JSON, then pipe it straight to `MONITOR_STATUS`. Avoids
hand-rolled Nunjucks templates and lets the report adapt to the actual
findings (empty groups collapse, ordering enforced).

```yaml
- step: HUB_COMPLETION
  response_format: json_object
  behavior: |
    Return JSON: { metrics, findings, markdownReport }.
    markdownReport must be a self-contained GFM document.
    Inline-HTML <kbd>/<mark> are stripped of styling — use emoji + bold instead.
  instruction: 'Review: {textContent}'

- step: MONITOR_METRICS
  data: '{{ flowContext.object.metrics }}'

- step: MONITOR_STATUS
  type: success
  message: '{{ flowContext.object.markdownReport }}'
```

### Pattern: Event-Driven Action (Auto-Trigger)

```yaml
- title: Auto-Generate SEO on Save
  hidden: true
  events:
    - source: aikit
      name: documentSaved
      ifRunning: skip
  flow:
    - step: HUB_COMPLETION
      instruction: 'Generate SEO title for: {textContent}'
    - step: SET_METADATA
      selector: '#seoTitleContainer > input'
```

## Trigger Integration Patterns

> ⚠️ **Swing v6+ deprecation:** the top-level `SLASH_MENU`,
> `ONECLICK_MENU`, and `TEXT_MENU` configs below are deprecated. New
> integrations should use the per-action `swing:` property
> (`swing.inlineMenu` with `showIn`, `swing.objectAction`,
> `swing.contextMenu`, `swing.onBlockDrop`). Full reference:
> **`docs/documentation/docs/guides/configuration/swing-integration.md`**.

### Per-action `swing:` integration (v6+, preferred)

```yaml
- title: AI Summary
  swing:
    inlineMenu:                       # text selection / slash / block menu
      enable: true
      label: 'AI Summary'
      icon: 'fa fa-robot'
      showIn:
        inlinetoolbar: true           # appears on text selection
        slashmenu: true               # appears in slash menu
        blockmenu: true               # appears in block (one-click) menu
      isEnabled: "{{ ctx.activeDocument.getSelection().getNode().elementName == 'p' }}"
    objectAction:                     # object three-dots menu
      enable: true
    contextMenu:                      # right-click context menu
      enable: true
  flow:
    - step: HUB_COMPLETION
      instruction: 'Summarize: {textContent}'
    - step: REPLACE_TEXT
      at: CURSOR
```

`showIn` is the v6+ replacement for the legacy menu configs:

| `showIn.*` flag | Legacy equivalent (deprecated) |
|---|---|
| `inlinetoolbar: true` | top-level `TEXT_MENU` |
| `slashmenu: true` | top-level `SLASH_MENU` |
| `blockmenu: true` | top-level `ONECLICK_MENU` |

### Per-action block-drop trigger (v6+)

```yaml
- title: Auto-translate Dropped Content
  hidden: true
  swing:
    onBlockDrop:
      enable: true
      runWhen:
        isCrossStory: true
      when: 'options.sourceLanguage !== options.targetLanguage'
  flow:
    - step: DEEPL_TRANSLATE
      instruction: '{{ flowContext._dropInfo.xmlContent | safe }}'
      target_lang: '{{ flowContext._dropInfo.targetLanguage }}'
    - step: REPLACE_XML
      at: CURSOR_PARAGRAPH
```

### Legacy: top-level Slash Menu (deprecated v6+)

```yaml
# ⚠️  Deprecated in Swing v6+. Use swing.inlineMenu + showIn.slashmenu
#     instead — see swing-integration.md.
AI_KIT:
  SLASH_MENU:
    story:
      items:
        - type: button
          icon: 'fa fa-magic'
          title: 'AI Complete'
          flowRef: 'ai.complete.text'   # references action `id`
```

### Legacy: top-level One-Click Menu (deprecated v6+)

```yaml
# ⚠️  Deprecated in Swing v6+. Use swing.inlineMenu + showIn.blockmenu
#     instead — see swing-integration.md.
AI_KIT:
  ONECLICK_MENU:
    story:
      items:
        - type: button
          icon: 'fa fa-redo'
          title: 'Rephrase Paragraph'
          flowRef: 'rephrase.paragraph'
          forContentItem: text
          forElement: p               # only show on <p> elements
```

## Reusable Blocks & Modules

### Inline Blocks (action-level)

```yaml
- title: My Action
  blocks:
    constants:
      MAX_WORDS: 100
      MODEL: gpt-4o
    vars:
      articleSummary: '{{ flowContext.text | truncate(200) }}'
    flows:
      notifySuccess:
        - step: SHOW_NOTIFICATION
          message: 'Done!'
  flow:
    - step: HUB_COMPLETION
      instruction: 'Summarize in {{ local.MAX_WORDS }} words: {textContent}'
      model: '{{ local.MODEL }}'
    - step: CALL_FLOW
      ref: local.notifySuccess
```

### Module Import Pattern

```yaml
# lib/prompts.ai-kit.module.yaml
blocks:
  constants:
    HEADLINE_INSTRUCTION: 'Generate a headline...'
  flows:
    generateAndReplace:
      - step: HUB_COMPLETION
        instruction: '{{ imports.prompts.HEADLINE_INSTRUCTION }}: {textContent}'
      - step: REPLACE_TEXT
        at: XPATH
        xpath: '/doc/story/grouphead/headline/p'
```

```yaml
# section file
section: Headlines
imports:
  - from: /SysConfig/ProActions/lib/prompts.ai-kit.module.yaml
    as: prompts
actions:
  - title: Generate Headline
    flow:
      - step: CALL_FLOW
        ref: imports.prompts.generateAndReplace
```

## Error Handling

### Preferred: Action-Level `onError`

```yaml
- title: Generate Summary
  flow:
    - step: HUB_COMPLETION
      instruction: 'Summarize: {textContent}'
    - step: REPLACE_TEXT
      at: XPATH
      xpath: '/doc/story/summary/p'
  onError:
    - step: SHOW_NOTIFICATION
      notificationType: error
      message: 'Failed to generate summary: {{ flowContext.error }}'
```

### Guard Clauses with END_IF

```yaml
- title: Translate Selection
  flow:
    - step: END_IF
      condition: '{{ not client.isTextSelected() }}'
      notification:
        type: warning
        message: 'Please select text first.'
    - step: DEEPL_TRANSLATE
      # ...continues only if text is selected
```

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
