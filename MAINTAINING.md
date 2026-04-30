# Maintaining the ProActions Skills

> Internal notes for skill maintainers. Users land on `README.md`.

## Repository layout

| Path | Role |
|---|---|
| `docs/skills/` | Source-of-truth for everything published as a skill |
| `docs/skills/skills/<skill-name>/` | One skill per directory; the contents become the skill repo's `skills/<skill-name>/` after publish |
| `docs/skills/skills/<skill-name>/SKILL.md` | Skill entry point (front-matter + body) |
| `docs/skills/skills/<skill-name>/references/` | On-demand reference material the skill links to |
| `docs/skills/skills/<skill-name>/scripts/` | Optional helper scripts shipped with the skill |
| `scripts/publish-skills.sh` | Publishes to the `em-al-wi/proactions-skills` repo |
| `scripts/publish-schemas.sh` | Publishes the JSON Schema files to the `em-al-wi/proactions-schema` repo |

## Schema bundle (proactions-author skill only)

The `proactions-author` skill validates user YAML against the published
ProActions JSON Schema. To avoid forcing every user to fetch schemas
over the network on first run (a permission prompt many environments
restrict), the published skill ships a frozen snapshot under
`references/schemas/` plus a manifest describing what was bundled.

### Source tree vs published skill

| | Source (this repo) | Published (`proactions-skills`) |
|---|---|---|
| `references/schemas/` | **gitignored, empty** | committed, populated at publish |
| Validator schema source | network fetch from `proactions-schema/main` (cached in `.schema-cache/`) | bundled files; no network needed |

The split is deliberate: `docs/schema/src/` in this repo is the
**unpublished** WIP version of the schemas. Shipping those would push
unreleased changes to users. The bundle pulls from the canonical
`em-al-wi/proactions-schema` repo at publish time.

### Publishing flow

1. Make schema changes in `docs/schema/src/`.
2. Run `pnpm test:decorators` and `pnpm docs:gen`.
3. **Publish the schema first** — `./scripts/publish-schemas.sh`.
   This builds and pushes to `em-al-wi/proactions-schema` (or
   `proactions-schema-next` with `--next`).
4. **Then publish the skills** — `./scripts/publish-skills.sh`.
   This clones `proactions-schema/main` (HEAD) into a temp dir, copies
   `schema/*.json` into the skill's `references/schemas/`, writes
   `references/schemas/.bundle-manifest.json` with the source repo, ref,
   sha, timestamp, and skill version, and pushes the result to
   `em-al-wi/proactions-skills`.
5. Verify with a dry-run any time: `./scripts/publish-skills.sh --dry-run`.

### `--next` (pre-release)

`publish-skills.sh --next` mirrors `publish-schemas.sh --next`. It
publishes the skill to `proactions-skills-next` and bundles from
`proactions-schema-next`, so a pre-release skill validates against
pre-release schemas. Use this to dogfood upcoming schema changes
before they hit the main edition.

### Dry-run fallback

When `publish-skills.sh --dry-run` runs in an environment that can't
reach the GHE schema repo (e.g. a contributor's checkout without GHE
access), the bundle step falls back to copying from `docs/schema/src/`
and stamps the manifest with `"dryRun": true`. This is **only** valid
for local dry-run verification — real publishes refuse to proceed if
the canonical clone fails.

### When to re-bundle

Any time the schema repo changes, the bundle in the published skill
goes stale. The validator prints the bundle's age on each run and adds
a soft `⚠️  consider --refresh` hint after 90 days. Users can bypass
the bundle on demand with `validate-flow.ts --refresh`. The right fix
is to re-publish the skill — that re-bundles from the latest schema sha.

## Adding a new skill

1. Create `docs/skills/skills/<new-skill>/SKILL.md` with proper YAML
   front-matter (`name`, `description`).
2. Add references / scripts as needed.
3. Add an entry to `docs/skills/README.md`'s "Available Skills" table.
4. Publish via `./scripts/publish-skills.sh`.

If the new skill needs its own schema bundle (or any other
publish-time-generated artifact), extend the bundle step in
`publish-skills.sh` — the schema bundle code there is intentionally
named with a `SKILL_SCHEMA_DIR` constant so similar pipelines can be
copy-pasted.
