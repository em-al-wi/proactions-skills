#!/usr/bin/env tsx

/**
 * ProActions YAML Flow Validator
 *
 * Validates ProActions AI-Kit YAML files against the published JSON Schema.
 * Auto-detects the appropriate schema based on file naming conventions and
 * YAML structure, then reports both validation errors and best-practice warnings.
 *
 * ## Usage
 *
 *   npx tsx validate-flow.ts <file.yaml>
 *   npx tsx validate-flow.ts <file.yaml> --strict
 *   npx tsx validate-flow.ts <file.yaml> --schema <schema-name>
 *
 * ## Setup (standalone — no ai-kit repo required)
 *
 * 1. Ensure Node.js v18+ is installed (for native `fetch` support)
 * 2. Install dependencies in this directory:
 *
 *      npm install ajv ajv-formats yaml tsx
 *
 *    Or if a package.json is present:
 *
 *      npm install
 *
 * 3. Run from any directory, passing the YAML file path:
 *
 *      npx tsx path/to/validate-flow.ts my-config.ai-kit.yaml
 *
 * ## Schema Resolution
 *
 * 1. If `--schema <name>` is provided, that schema is used directly.
 * 2. If the YAML file starts with `# yaml-language-server: $schema=...`, the schema URL is parsed.
 * 3. Otherwise, the script auto-detects from filename pattern and YAML structure.
 *
 * Schemas are fetched from the published GitHub repository:
 * https://github.com/em-al-wi/proactions-schema
 *
 * Fetched schemas are cached locally in a `.schema-cache/` directory (next to
 * this script) so subsequent runs don't require network access.
 *
 * ## Alternative: In-Editor Validation (no Node.js required)
 *
 * For environments where Node.js is not available, add the schema header on
 * line 1 of your YAML file for real-time IDE validation:
 *
 *   # yaml-language-server: $schema=https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema/ai-kit.schema.json
 */

import * as fs from 'fs';
import * as path from 'path';

import Ajv, { type ErrorObject } from 'ajv';
import addFormats from 'ajv-formats';
import * as yaml from 'yaml';

// ──────────────────────────────────────────────
// Constants
// ──────────────────────────────────────────────

/** Published schema base URL on GitHub */
const REMOTE_SCHEMA_BASE = 'https://raw.githubusercontent.com/em-al-wi/proactions-schema/main/schema';

/** Local cache directory for downloaded schemas (avoids repeated network calls) */
const SCHEMA_CACHE_DIR = path.resolve(__dirname, '.schema-cache');

/** All known schema filenames and the detection heuristics that select them */
const SCHEMA_MAP: Record<string, string> = {
  'ai-kit.schema.json': 'ai-kit.schema.json',
  'partial-section.schema.json': 'partial-section.schema.json',
  'partial-action.schema.json': 'partial-action.schema.json',
  'partial-step.schema.json': 'partial-step.schema.json',
  'partial-blocks.schema.json': 'partial-blocks.schema.json',
  'partial-floatingMenu.schema.json': 'partial-floatingMenu.schema.json',
  'partial-services.schema.json': 'partial-services.schema.json',
  'partial-templates.schema.json': 'partial-templates.schema.json',
  'partial-monitor.schema.json': 'partial-monitor.schema.json',
  'partial-step.form.schema.json': 'partial-step.form.schema.json',
  'partial-builtin-tools.schema.json': 'partial-builtin-tools.schema.json',
};

// ──────────────────────────────────────────────
// Schema loading
// ──────────────────────────────────────────────

/**
 * Load a schema file, using a local cache when available to avoid
 * repeated network requests. If not cached, fetch from GitHub and
 * store in `.schema-cache/` next to this script.
 */
async function loadSchemaContent(schemaFileName: string): Promise<string> {
  // Try the local cache first (previous downloads)
  const cachedPath = path.join(SCHEMA_CACHE_DIR, schemaFileName);
  if (fs.existsSync(cachedPath)) {
    return fs.readFileSync(cachedPath, 'utf8');
  }

  // Fetch from the published GitHub repository
  const url = `${REMOTE_SCHEMA_BASE}/${schemaFileName}`;
  console.log(`  ⬇  Fetching schema: ${url}`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch schema from ${url}: ${res.status} ${res.statusText}`);
  }
  const content = await res.text();

  // Cache locally for subsequent runs
  try {
    if (!fs.existsSync(SCHEMA_CACHE_DIR)) {
      fs.mkdirSync(SCHEMA_CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(cachedPath, content, 'utf8');
  } catch {
    // Non-critical: caching failure shouldn't block validation
  }

  return content;
}

/**
 * Load all known schemas into the Ajv instance so that $ref
 * cross-references between partial schemas resolve correctly.
 */
async function loadAllSchemas(ajv: Ajv): Promise<void> {
  for (const fileName of Object.keys(SCHEMA_MAP)) {
    try {
      const content = await loadSchemaContent(fileName);
      const schema = JSON.parse(content);
      schema.$id ??= fileName;
      ajv.addSchema(schema, fileName);
    } catch {
      // Non-critical: some sub-schemas may not exist in older versions
    }
  }
}

// ──────────────────────────────────────────────
// Schema detection
// ──────────────────────────────────────────────

/**
 * Parse an inline `# yaml-language-server: $schema=<url>` comment
 * from the first lines of the YAML file.
 */
function extractInlineSchema(rawYaml: string): string | null {
  const match = rawYaml.match(/^#\s*yaml-language-server:\s*\$schema\s*=\s*(\S+)/m);
  if (!match) return null;

  const url = match[1];
  // Extract just the filename from the URL
  const fileName = url.split('/').pop();
  if (fileName && fileName in SCHEMA_MAP) {
    return fileName;
  }
  // If the URL doesn't match a known filename, return the full URL
  return url;
}

/**
 * Detect the correct schema based on filename pattern.
 *
 * Convention: `*.ai-kit.yaml` → main schema,
 * `*.ai-kit.section.yaml` → partial-section, etc.
 */
function detectSchemaByFilename(filePath: string): string | null {
  const basename = path.basename(filePath).toLowerCase();

  if (basename.endsWith('.ai-kit.section.yaml')) return 'partial-section.schema.json';
  if (basename.endsWith('.ai-kit.action.yaml')) return 'partial-action.schema.json';
  if (basename.endsWith('.ai-kit.step.yaml')) return 'partial-step.schema.json';
  if (basename.endsWith('.ai-kit.module.yaml')) return 'partial-blocks.schema.json';
  if (basename.endsWith('.ai-kit.services.yaml')) return 'partial-services.schema.json';
  if (basename.endsWith('.ai-kit.menu.yaml')) return 'partial-floatingMenu.schema.json';
  if (basename.endsWith('.ai-kit.template.yaml')) return 'partial-templates.schema.json';
  if (basename.endsWith('.ai-kit.yaml')) return 'ai-kit.schema.json';

  return null;
}

/**
 * Detect schema from the YAML document structure when filename
 * conventions and inline comments don't provide a match.
 */
function detectSchemaByStructure(doc: unknown): string {
  if (!doc || typeof doc !== 'object') return 'ai-kit.schema.json';

  const obj = doc as Record<string, unknown>;

  // Full config with AI_KIT root key
  if ('AI_KIT' in obj) return 'ai-kit.schema.json';

  // Section file: has `section` + `actions`
  if ('section' in obj && 'actions' in obj) return 'partial-section.schema.json';

  // Action file: has `title` + `flow`
  if ('title' in obj && 'flow' in obj) return 'partial-action.schema.json';

  // Single step
  if ('step' in obj) return 'partial-step.schema.json';

  // Block definitions: has constants/vars/flows/scripts
  const blockKeys = ['constants', 'vars', 'flows', 'scripts'];
  if (blockKeys.some((k) => k in obj)) return 'partial-blocks.schema.json';

  // Menu definitions: has nested objects with `items` arrays
  const values = Object.values(obj);
  if (
    values.length > 0 &&
    values.every((v) => typeof v === 'object' && v !== null && 'items' in (v as Record<string, unknown>))
  ) {
    return 'partial-floatingMenu.schema.json';
  }

  // Service definitions: has nested objects with endpoint/apiKey
  if (
    values.length > 0 &&
    values.some((v) => {
      if (typeof v !== 'object' || v === null) return false;
      const sv = v as Record<string, unknown>;
      return 'endpoint' in sv || 'apiKey' in sv;
    })
  ) {
    return 'partial-services.schema.json';
  }

  // Fallback
  return 'ai-kit.schema.json';
}

// ──────────────────────────────────────────────
// Best-practice warnings (non-schema checks)
// ──────────────────────────────────────────────

interface Warning {
  path: string;
  message: string;
}

/**
 * Check for common best-practice issues that the JSON schema
 * cannot enforce (security, style, maintainability).
 */
function checkBestPractices(doc: unknown, rawYaml: string): Warning[] {
  const warnings: Warning[] = [];

  // 1. Missing schema header comment
  if (!rawYaml.match(/^#\s*yaml-language-server:\s*\$schema/m)) {
    warnings.push({
      path: '(file)',
      message: 'Missing `# yaml-language-server: $schema=...` header. Add it on line 1 for IDE validation.',
    });
  }

  // 2. API key exposure check
  if (/apiKey\s*:\s*['"]?sk-/i.test(rawYaml)) {
    warnings.push({
      path: 'SERVICES',
      message: '⚠️  Possible API key exposed in YAML! Use HUB middleware for centralized key management.',
    });
  }

  // 3. Excessive SCRIPTING usage
  const scriptingCount = (rawYaml.match(/step:\s*SCRIPTING/g) || []).length;
  if (scriptingCount > 3) {
    warnings.push({
      path: '(flow)',
      message: `Found ${scriptingCount} SCRIPTING steps. Consider using built-in steps or Nunjucks filters instead.`,
    });
  }

  // 4. Direct OPENAI_COMPLETION usage (should prefer HUB_COMPLETION)
  if (/step:\s*OPENAI_COMPLETION/i.test(rawYaml)) {
    warnings.push({
      path: '(flow)',
      message: 'Using OPENAI_COMPLETION directly. Prefer HUB_COMPLETION for centralized key management and routing.',
    });
  }

  // 5. Missing onError handler
  if (doc && typeof doc === 'object' && 'AI_KIT' in (doc as Record<string, unknown>)) {
    const aikit = (doc as Record<string, unknown>).AI_KIT as Record<string, unknown> | undefined;
    const sections = aikit?.SECTIONS;
    if (Array.isArray(sections)) {
      for (const section of sections) {
        if (typeof section !== 'object' || !section) continue;
        const actions = (section as Record<string, unknown>).actions;
        if (!Array.isArray(actions)) continue;
        for (const action of actions) {
          if (typeof action !== 'object' || !action) continue;
          const a = action as Record<string, unknown>;
          if (a.flow && !a.onError) {
            warnings.push({
              path: `action "${a.title || '(untitled)'}"`,
              message: 'No `onError` handler. Consider adding one for user-friendly error feedback.',
            });
          }
        }
      }
    }
  }

  // 6. Mixed variable syntax (common mistake)
  const mixedVarPattern =
    /\{\{\s*(textContent|selectedText|xmlContent|paragraphText|paragraphXML|documentId|documentLoid|documentName|issueDate|BASE_URL|userName|userId|appName|edapiUrl|edapiToken)\s*\}\}/;
  if (mixedVarPattern.test(rawYaml)) {
    const match = rawYaml.match(mixedVarPattern);
    warnings.push({
      path: '(template)',
      message: `Built-in variable "${match?.[1]}" should use single braces {${match?.[1]}}, not double braces {{ }}.`,
    });
  }

  return warnings;
}

// ──────────────────────────────────────────────
// Formatting helpers
// ──────────────────────────────────────────────

/** Format Ajv errors into human-readable strings */
function formatErrors(errors: ErrorObject[]): string[] {
  return errors.map((err) => {
    const path = err.instancePath || '/';
    const msg = err.message || 'unknown error';
    const extra = err.params
      ? Object.entries(err.params)
          .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
          .join(', ')
      : '';
    return `  ❌ ${path}: ${msg}${extra ? ` (${extra})` : ''}`;
  });
}

// ──────────────────────────────────────────────
// Main
// ──────────────────────────────────────────────

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  // Parse CLI arguments
  let inputFile: string | undefined;
  let forceSchema: string | undefined;
  let strict = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--schema' && args[i + 1]) {
      forceSchema = args[++i];
    } else if (args[i] === '--strict') {
      strict = true;
    } else if (!args[i].startsWith('--')) {
      inputFile = args[i];
    }
  }

  if (!inputFile) {
    console.error('Usage: npx tsx validate-flow.ts <file.yaml> [--strict] [--schema <name>]');
    console.error('');
    console.error('Options:');
    console.error('  --strict         Treat best-practice warnings as errors');
    console.error('  --schema <name>  Force a specific schema (e.g. "partial-section.schema.json")');
    process.exit(1);
  }

  // Resolve the input file path (relative to cwd)
  const filePath = path.resolve(inputFile);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ File not found: ${filePath}`);
    process.exit(1);
  }

  console.log(`\n🔍 Validating: ${path.relative(process.cwd(), filePath)}`);
  console.log('─'.repeat(60));

  // Read and parse the YAML file
  const rawYaml = fs.readFileSync(filePath, 'utf8');
  let doc: unknown;
  try {
    doc = yaml.parse(rawYaml);
  } catch (err) {
    console.error(`❌ YAML parse error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  // Determine which schema to use (priority: CLI flag > inline > filename > structure)
  let schemaName: string;
  if (forceSchema) {
    schemaName = forceSchema.endsWith('.json') ? forceSchema : `${forceSchema}.schema.json`;
    console.log(`  📋 Schema (forced): ${schemaName}`);
  } else {
    const inline = extractInlineSchema(rawYaml);
    const byFilename = detectSchemaByFilename(filePath);
    const byStructure = detectSchemaByStructure(doc);

    schemaName = inline ?? byFilename ?? byStructure;

    const source = inline ? 'inline comment' : byFilename ? 'filename pattern' : 'structure detection';
    console.log(`  📋 Schema: ${schemaName} (detected via ${source})`);
  }

  // Set up Ajv and load all schemas
  const ajv = new Ajv({
    strict: false,
    allErrors: true,
    verbose: true,
  });
  addFormats(ajv);

  try {
    await loadAllSchemas(ajv);
  } catch (err) {
    console.error(`❌ Failed to load schemas: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  // Validate the document against the detected schema
  const validate = ajv.getSchema(schemaName);
  if (!validate) {
    console.error(`❌ Schema "${schemaName}" not found. Available schemas:`);
    for (const name of Object.keys(SCHEMA_MAP)) {
      console.error(`    - ${name}`);
    }
    process.exit(1);
  }

  const valid = validate(doc);

  // Report schema validation results
  if (valid) {
    console.log('\n  ✅ Schema validation passed');
  } else {
    console.log('\n  ❌ Schema validation failed:\n');
    const formatted = formatErrors(validate.errors || []);
    for (const line of formatted) {
      console.log(line);
    }
  }

  // Run best-practice checks
  const warnings = checkBestPractices(doc, rawYaml);
  if (warnings.length > 0) {
    console.log(`\n  ⚠️  Best-practice warnings (${warnings.length}):\n`);
    for (const w of warnings) {
      console.log(`    ⚠ [${w.path}] ${w.message}`);
    }
  } else {
    console.log('\n  ✅ No best-practice warnings');
  }

  // Summary
  console.log('\n' + '─'.repeat(60));

  const hasSchemaErrors = !valid;
  const hasStrictWarnings = strict && warnings.length > 0;

  if (hasSchemaErrors || hasStrictWarnings) {
    const errorCount = (validate.errors?.length || 0) + (strict ? warnings.length : 0);
    console.log(`\n💥 Validation failed with ${errorCount} issue(s).`);
    process.exit(1);
  } else {
    console.log('\n🎉 Validation passed!');
    if (warnings.length > 0) {
      console.log(`   (${warnings.length} non-blocking warning(s) — use --strict to enforce)`);
    }
    process.exit(0);
  }
}

// Run the validator
main().catch((err) => {
  console.error(`\n💥 Unexpected error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
