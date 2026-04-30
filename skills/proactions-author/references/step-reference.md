# ProActions Step Quick Reference

> Condensed reference for the AI agent. For full docs see [proactions-docs-md](https://github.com/em-al-wi/proactions-docs-md).

## Step Categories at a Glance

### LLM / AI Completion
| Step | When to Use |
|---|---|
| `HUB_COMPLETION` | **Default choice** — routes via Hub middleware (central keys, logging, routing) |
| `OPENAI_COMPLETION` | Direct OpenAI API (only when Hub not available) |
| `AZURE_OPENAI_COMPLETION` | Direct Azure OpenAI (only when Hub not available) |

> ⚠️ **Always use `HUB_COMPLETION`** unless the user explicitly requests a direct provider.
> Never expose API keys directly in YAML — let the Hub manage them server-side.

**Key properties:** `instruction`, `behavior`, `model`, `response_format` (`list` / `json_object` / JSON schema), `tools`, `builtinTools`, `stream`, `feedback`, `options { temperature, max_tokens, ... }`

### Content Retrieval (Editor → Flow)
| Step | Returns |
|---|---|
| `GET_TEXT_CONTENT` | Text from XPath or location → `flowContext.text` |
| `GET_XML_CONTENT` | XML from XPath or location → `flowContext.xml` |
| `GET_PURE_TEXT` | Full document pure text → `flowContext.text` |
| `SELECTED_OBJECT` | Info about currently selected CMS object |
| `GET_ZONES` | Layout zones from DWP/Report |

### Content Writing (Flow → Editor)
| Step | Does |
|---|---|
| `REPLACE_TEXT` | Replace at CURSOR / CURSOR_PARAGRAPH / XPATH / SELECTION |
| `INSERT_TEXT` | Insert text at position |
| `INSERT_XML` | Insert raw XML |
| `INSERT_LIST` | Insert bulleted/numbered list |
| `INSERT_OBJECT` | Insert CMS object reference |
| `REPLACE_XML` | Replace XML at location |
| `SET_METADATA` | Set object panel field value (by CSS selector) |

### User Interaction (Simple)
| Step | Does |
|---|---|
| `USER_SELECT` | Selection from list → `flowContext.text` |
| `USER_PROMPT` / `PROMPT` | Text input → `flowContext.text` |
| `FORM` | Multi-field form → `flowContext.form` |
| `FILE_UPLOAD` | File upload → `flowContext.file` |
| `SHOW_NOTIFICATION` | Toast message (info/warning/error) |
| `SHOW_RESPONSE` | Modal with HTML/Markdown content |

### User Interaction — Flow Monitor (Agentic / Advanced)
| Step | Does | Key properties |
|---|---|---|
| `MONITOR_STATUS` | Append a feedback entry to the Flow Monitor. **The `message` is rendered as GFM markdown** (tables, headings, lists, blockquotes, code, inline-HTML allowlist). Use for both one-line status updates *and* long-form rich reports. | `message` (markdown), `type` (`info`/`status`/`warning`/`success`/`error`), `clear` |
| `MONITOR_METRICS` | Display metrics / KPIs as key→numeric-value pairs. | `data` (object: key→value), `title` |
| `MONITOR_KEYVALUE` | Display key-value pairs (mixed-type values). | `data` (object), `title` |
| `MONITOR_TABLE` | Display tabular data. **Columns are auto-derived from the keys of the first object** in `data` — there is no `columns:` config. `data` MUST be an actual array reference at runtime; a string template `"{{ flowContext.x.y }}"` only works when the path is single-segment (see "Resolver fast-path gotcha" in `yaml-patterns.md`). | `data` (array of objects), `title`, `maxRows` |
| `MONITOR_JSON` | Display a JSON tree (collapsible). | `data` (object/array), `title` |
| `MONITOR_CONFIRM` | Yes/No confirmation dialog. Sets `flowContext.confirmed`. **Has a `content:` field that supports markdown** for displaying AI-generated text alongside the prompt (e.g. "Approve this rewrite?" + the rewrite itself). | `message`, `content` (markdown, optional), `confirm` (label), `cancel` (label), `confirmType` (`primary`/`success`/`warning`/`danger`), `timeout` |
| `MONITOR_CHOICE` | User picks one option from a list. | `message`, `options[]`, `customInput` |
| `MONITOR_INPUT` | Inline text input. | `message`, `placeholder`, `default` |

> **Best practice:** Prefer the agentic path — let the LLM drive the
> monitor via `builtinTools: [addStatusFeedback, addTableFeedback,
> addMetricsFeedback, addKeyValueFeedback, askConfirmation, ...]` rather
> than orchestrating each `MONITOR_*` step by hand. See `SKILL.md` Step 2
> ("Choose Agentic vs Classic Workflow") and the AI Integration guide.

> **There is no `MONITOR_FEEDBACK` step.** If a user asks for one, they
> mean either: (a) `MONITOR_STATUS` with a markdown `message`, or
> (b) `MONITOR_CONFIRM` with `content:` for markdown alongside an
> approve/reject prompt.

> **Markdown rendering caveats** (Flow Monitor output): `<kbd>`, `<mark>`,
> `<small>`, `<sub>`, `<sup>`, `<ins>`, `<del>` survive DOMPurify but the
> monitor panel ships no CSS for them — on a dark theme they typically
> render indistinguishable from surrounding text. Use emoji + **bold**
> for visual differentiation instead.

### Control Flow
| Step | Does |
|---|---|
| `IF` | Conditional: `condition` → `then` / `else` |
| `SWITCH` | Multi-case branching |
| `FOR` | Loop over `items` array or `start`→`end` range |
| `WHILE` | Loop while `condition` is true |
| `BREAK` | Break out of current loop |
| `PARALLEL` | Run branches concurrently |
| `TRY` | try/catch error handling |
| `END` / `END_IF` | Stop flow (optionally with condition + notification) |
| `SET` | Assign variables to `flowContext` |
| `CALL_FLOW` | Call a named reusable flow (`ref:` block reference) |
| `CALL_TEMPLATE` | Call a named template flow |
| `EMIT_EVENT` | Emit internal event for other subscribed actions |
| `PLATFORM` | Branch by platform (swing/prime/standalone) |
| `SLEEP` | Pause execution |
| `DEBUG` | Log flowContext to console |

### External Services
| Step | Does |
|---|---|
| `REST` / `SERVICE_REST` | Generic HTTP request → `flowContext.text` / `.json` |
| `DEEPL_TRANSLATE` | Translate text via DeepL |
| `DEEPL_WRITE` | Rephrase text via DeepL Write |
| `HUB_MCP_INVOKE` | Call an MCP server tool via Hub |
| `EDAPI_OBJECT_CONTENT` | Retrieve CMS object content via EDAPI |
| `UPLOAD` | Upload file to CMS repository |

### Utility
| Step | Does |
|---|---|
| `SCRIPTING` | Execute inline JavaScript (use sparingly!) |
| `PARSE_JSON` | Parse JSON string → object |
| `DOWNLOAD` | Download file to user's browser |
| `TO_LIST` | Convert text to list |
| `MARKDOWN_TO_HTML` | Convert markdown to HTML |

## Built-in Variables

### Document Context (single braces)
`{textContent}`, `{xmlContent}`, `{selectedText}`, `{selectedXml}`, `{paragraphText}`, `{paragraphXML}`, `{documentId}`, `{documentLoid}`, `{documentName}`, `{issueDate}`

### System
`{BASE_URL}`, `{userName}`, `{userId}`, `{appName}`, `{edapiUrl}`, `{edapiToken}`

### Custom Variables (double braces — Nunjucks)
`{{ flowContext.myVar }}`, `{{ global.myConst }}`, `{{ section.myVar }}`, `{{ local.myVar }}`, `{{ imports.alias.myVar }}`

## Nunjucks Filters

### Standard Nunjucks Builtin Filters

These are provided by the Nunjucks template engine.
See: https://mozilla.github.io/nunjucks/templating.html#builtin-filters

| Filter | Description |
|---|---|
| `abs` | Absolute value |
| `batch(n)` | Split into groups of n items |
| `capitalize` | First letter uppercase, rest lowercase |
| `center` | Center text in a field |
| `default(val)` / `d(val)` | Default value if undefined |
| `dictsort` | Sort a dict, yield (key, value) pairs |
| `dump` | JSON.stringify for debugging |
| `escape` / `e` | HTML-escape special characters |
| `first` | First item of array or string |
| `float` | Convert to float (default 0.0) |
| `forceescape` | Force HTML escape (may double-escape) |
| `groupby(attr)` | Group items by attribute |
| `indent(n)` | Indent string with spaces |
| `int` | Convert to integer (default 0) |
| `join(sep)` | Join array into string |
| `last` | Last item of array or string |
| `length` | Length of array, string, or object |
| `list` | Convert value to list |
| `lower` | Lowercase |
| `nl2br` | Newlines → `<br>` |
| `random` | Random item from array |
| `reject(test)` | Filter out items passing test |
| `rejectattr(attr)` | Filter out objects by attribute test |
| `replace(old, new)` | Replace substring |
| `reverse` | Reverse string or array |
| `round(n)` | Round a number |
| `safe` | Mark as safe (no auto-escape) |
| `select(test)` | Keep items passing test |
| `selectattr(attr)` | Keep objects by attribute test |
| `slice(n)` | Slice into n groups |
| `sort(reverse, caseSens, attr)` | Sort array |
| `string` | Convert to string |
| `striptags` | Strip HTML/XML tags |
| `sum` | Sum of array items |
| `title` | Titlecase |
| `trim` | Strip leading/trailing whitespace |
| `truncate(n)` | Truncate string to length |
| `upper` | Uppercase |
| `urlencode` | URL-encode |
| `urlize` | Convert URLs to clickable links |
| `wordcount` | Count words |

### ProActions Custom Filters

These are custom filters registered by the ProActions resolver engine (defined in `src/aikit/resolver/filters.ts`).

| Filter | Description | Example |
|---|---|---|
| `getAttr(key)` | Get a single own attribute from an object | `{{ obj \| getAttr("name") }}` |
| `find(attr, val)` | First array item where `attr === val` | `{{ items \| find("id", 42) }}` |
| `includes(x)` | True if array/string contains value | `{{ tags \| includes("news") }}` |
| `contains(sub)` | True if string contains substring | `{{ text \| contains("hello") }}` |
| `startsWith(prefix)` | True if string starts with prefix | `{{ url \| startsWith("https") }}` |
| `endsWith(suffix)` | True if string ends with suffix | `{{ file \| endsWith(".xml") }}` |
| `pluck(path)` | Extract dotted path from each array item | `{{ items \| pluck("meta.title") }}` |
| `pick(k1, k2, ...)` | New object with only named keys | `{{ obj \| pick("a", "b") }}` |
| `unique` | Deduplicate array items | `{{ tags \| unique }}` |
| `flatten` | Recursively flatten nested arrays | `{{ nested \| flatten }}` |
| `chunk(n)` | Split array into groups of n | `{{ items \| chunk(3) }}` |
| `split(sep)` | Split string by separator | `{{ csv \| split(",") }}` |
| `json` | Serialize to JSON string | `{{ obj \| json }}` |
| `toInt` | Convert to integer (0 on failure) | `{{ str \| toInt }}` |
| `toFloat` | Convert to float (0 on failure) | `{{ str \| toFloat }}` |
| `padStart(len, char)` | Left-pad string to target length | `{{ num \| padStart(3, "0") }}` |
| `match(pattern, flags)` | RegExp match on string | `{{ text \| match("\\d+") }}` |
| `keys` | Own enumerable keys of an object | `{{ obj \| keys }}` |
| `values` | Own enumerable values of an object | `{{ obj \| values }}` |
| `entries` | Own enumerable [key, value] pairs | `{{ obj \| entries }}` |
| `isString` | True if value is a string | `{{ val \| isString }}` |
| `isNumber` | True if value is a number | `{{ val \| isNumber }}` |
| `isObject` | True if value is an object | `{{ val \| isObject }}` |
| `isNull` | True if value is null | `{{ val \| isNull }}` |

## `client` Object Functions (use in Nunjucks)
`client.getDocumentId()`, `client.getDocumentName()`, `client.getObjectType()`, `client.getWorkflowStatus()`, `client.getTextContent()`, `client.getXmlContent()`, `client.isReadonly()`, `client.isTextSelected()`, `client.getBaseUrl()`, `client.getMetadata()`, `client.getSelectedElement()`
