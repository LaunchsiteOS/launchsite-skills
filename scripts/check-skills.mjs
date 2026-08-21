#!/usr/bin/env node
/**
 * Validate every skill against the published LaunchSite MCP contract.
 *
 * The failure this exists to catch: a skill naming a tool that does not exist. Nothing about a
 * Markdown file stops you writing `coach_delete_client`, and nothing at runtime warns you either —
 * the model calls it confidently and the coach sees "Unknown or unavailable tool" halfway through
 * a migration. Tool names drift (renames, exclusions, whole namespaces), so this is checked in CI
 * on every push rather than trusted to review.
 *
 * Run:  node scripts/check-skills.mjs
 * No dependencies. Node 18+.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, relative, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const skillsDir = join(root, 'skills')

const errors = []
const warnings = []
const fail = (file, msg) => errors.push(`${relative(root, file).replace(/\\/g, '/')}: ${msg}`)
const warn = (file, msg) => warnings.push(`${relative(root, file).replace(/\\/g, '/')}: ${msg}`)

// ── The contract ─────────────────────────────────────────────────────────────────────────────
let contract
try {
  contract = JSON.parse(readFileSync(join(root, 'tools.json'), 'utf8'))
} catch (err) {
  console.error(`Could not read tools.json: ${err.message}`)
  console.error('Regenerate it from the LaunchSite OS repo with `npm run mcp:export`.')
  process.exit(1)
}
const toolNames = new Set(contract.tools.map(t => t.name))
const readOnly = new Set(contract.tools.filter(t => t.annotations?.readOnlyHint).map(t => t.name))
const destructive = new Set(contract.tools.filter(t => t.annotations?.destructiveHint).map(t => t.name))

// Capabilities the server refuses at any quota (lib/mcp/surface.ts: PERMANENTLY_EXCLUDED and the
// `dangerousName` regex). A skill must never present one as something a coach can do — the whole
// point of the repo is that following a skill works.
const FORBIDDEN_PATTERNS = [
  /(^|_)delete(_|$)/, /(^|_)billing(_|$)/, /(^|_)subscription(_|$)/, /(^|_)owner(ship)?(_|$)/,
  /(^|_)permission(_|$)/, /(^|_)credential(_|$)/, /(^|_)secret(_|$)/, /(^|_)export_all(_|$)/,
]
const EXPLICITLY_EXCLUDED = new Set([
  'coach_delete_template', 'coach_delete_calendar_events', 'coach_delete_automation',
  'coach_deactivate_client', 'coach_bulk_message_clients',
])

// Identifiers shaped exactly like a tool name that are NOT tools. Without this the checker reports
// a documented FIELD as a missing tool, and the only way to satisfy it would be to stop naming the
// field — which would make the docs worse. Add sparingly and say what each one actually is.
const KNOWN_NON_TOOLS = new Set([
  'coach_notes_for_ai', // a lab-intake field on client_profiles.lab_intake
  'coach_id',           // the ownership column on nearly every table
  'coach_ai_skills',    // the in-app skills table
  'coach_assigned',     // a crm_build_workflow TRIGGER value, not a tool
])

// ── Walk the skills ──────────────────────────────────────────────────────────────────────────
const walk = dir => readdirSync(dir).flatMap(entry => {
  const full = join(dir, entry)
  return statSync(full).isDirectory() ? walk(full) : [full]
})

let skillDirs
try {
  skillDirs = readdirSync(skillsDir).filter(e => statSync(join(skillsDir, e)).isDirectory())
} catch {
  console.error(`No skills/ directory at ${skillsDir}`)
  process.exit(1)
}
if (skillDirs.length === 0) {
  console.error('skills/ is empty.')
  process.exit(1)
}

const knownSkills = new Set(skillDirs)
// A tool token, deliberately anchored so prose like "the coach_ namespace" does not match and a
// trailing period does not become part of the name.
const TOOL_TOKEN = /\b(coach|crm|launchpoint)_[a-z0-9]+(?:_[a-z0-9]+)*\b/g
const NAMESPACE_ONLY = /^(coach|crm|launchpoint)_$/

let checkedFiles = 0
let checkedTokens = 0

for (const skill of skillDirs) {
  const skillPath = join(skillsDir, skill)
  const skillMd = join(skillPath, 'SKILL.md')

  // 1. Frontmatter
  let body = ''
  try {
    body = readFileSync(skillMd, 'utf8')
  } catch {
    fail(skillMd, 'missing SKILL.md')
    continue
  }
  const fm = body.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!fm) {
    fail(skillMd, 'missing YAML frontmatter (must open with a --- fence on line 1)')
  } else {
    const nameLine = fm[1].match(/^name:\s*(.+)$/m)
    const descLine = fm[1].match(/^description:\s*([\s\S]+?)(?=\n[a-z-]+:|$)/m)
    if (!nameLine) fail(skillMd, 'frontmatter has no `name`')
    else if (nameLine[1].trim().replace(/^["']|["']$/g, '') !== skill) {
      fail(skillMd, `frontmatter name "${nameLine[1].trim()}" does not match directory "${skill}"`)
    }
    if (!descLine || descLine[1].trim().replace(/^["']|["']$/g, '').length < 40) {
      fail(skillMd, '`description` is missing or under 40 chars — it is what makes the skill trigger')
    }
  }

  // 2. Every Markdown file in the skill
  for (const file of walk(skillPath).filter(f => f.endsWith('.md'))) {
    const text = readFileSync(file, 'utf8')
    checkedFiles += 1

    // `{{ ... }}` spans are template expressions in automation and workflow configs — their
    // contents are node ids, JSON keys and variables, NOT tool names. Blank them before scanning
    // so a documented key like `{{ $node["n2"].json.coach_note }}` is not reported as a missing
    // tool. Replaced with spaces rather than removed so nothing on either side is joined together.
    const scannable = text.replace(/\{\{[\s\S]*?\}\}/g, m => ' '.repeat(m.length))

    // Tool names must be real.
    for (const match of scannable.matchAll(TOOL_TOKEN)) {
      const token = match[0]
      if (NAMESPACE_ONLY.test(token) || KNOWN_NON_TOOLS.has(token)) continue
      checkedTokens += 1
      if (!toolNames.has(token)) {
        // Distinguish "excluded on purpose" from "typo" — they need different fixes.
        if (EXPLICITLY_EXCLUDED.has(token) || FORBIDDEN_PATTERNS.some(re => re.test(token))) {
          fail(file, `"${token}" is never reachable over MCP — do not present it as usable`)
        } else {
          fail(file, `"${token}" is not in the published contract (typo, or renamed since the last export?)`)
        }
      }
    }

    // Every relative link must resolve to a file that exists. This covers cross-links between
    // skills, links down into references/ and scripts/, and links back up to the repo root — a
    // dead link in a skill sends the model looking for guidance that is not there.
    for (const match of text.matchAll(/\]\((?!https?:|mailto:|#)([^)\s]+)\)/g)) {
      const href = match[1].split('#')[0]
      if (!href) continue
      const targetPath = resolve(dirname(file), href)
      if (!existsSync(targetPath)) {
        fail(file, `link to "${href}" does not resolve`)
      }
    }
  }

  // 3. A skill that writes must tell the coach what the write costs them. The repo's core promise
  //    is that following a skill never surprises a coach, and write tools are where that breaks.
  //    These are warnings, not errors — the check is for whether the subject is discussed AT ALL,
  //    which is coarse on purpose. A per-tool proximity rule fired on almost every skill and the
  //    noise made the two real findings invisible.
  const mentioned = [...body.matchAll(TOOL_TOKEN)].map(m => m[0]).filter(t => toolNames.has(t))
  const writesMentioned = new Set(mentioned.filter(t => !readOnly.has(t)))

  const CONSEQUENCE = /permission prompt|approv|confirm|immediately|cannot be undone|not undoable|before you (do|send|call|run)|show (the coach|it to)|tell the coach|say (what|who|how many)|reaches (a|real)|real (person|people)/i
  if (writesMentioned.size > 0 && !CONSEQUENCE.test(body)) {
    warn(skillMd, `uses ${writesMentioned.size} writing tool(s) but never says what a write costs the coach`)
  }

  const OVERWRITE = /overwrit|replac|upsert|destructive|in place|cannot be undone|not undoable/i
  const destructiveMentioned = [...writesMentioned].filter(t => destructive.has(t))
  if (destructiveMentioned.length > 0 && !OVERWRITE.test(body)) {
    warn(skillMd, `uses destructive tool(s) (${destructiveMentioned.slice(0, 3).join(', ')}) but never explains that something gets overwritten`)
  }
}

// ── Report ───────────────────────────────────────────────────────────────────────────────────
const plural = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`
console.log(`Checked ${plural(skillDirs.length, 'skill')}, ${plural(checkedFiles, 'markdown file')}, ${plural(checkedTokens, 'tool reference')} against ${contract.toolCount} published tools.`)

if (warnings.length) {
  console.log(`\n${plural(warnings.length, 'warning')}:`)
  for (const w of warnings) console.log(`  ! ${w}`)
}
if (errors.length) {
  console.error(`\n${plural(errors.length, 'error')}:`)
  for (const e of errors) console.error(`  x ${e}`)
  process.exit(1)
}
console.log('\nAll good.')
