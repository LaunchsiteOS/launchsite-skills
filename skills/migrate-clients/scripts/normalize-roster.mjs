#!/usr/bin/env node
/**
 * Turn a coaching-platform client export into LaunchSite `coach_import_clients` rows.
 *
 * WHAT THIS DOES AND DOES NOT DO
 * ------------------------------
 * Reads ONE local CSV file and prints JSON to stdout. That is all.
 *
 *   - It makes no network calls of any kind.
 *   - It does not know your LaunchSite credentials and cannot reach LaunchSite.
 *   - It writes nothing to disk unless you redirect stdout yourself.
 *   - Node standard library only. No npm install.
 *
 * It exists because hand-transcribing three hundred rows through a language model is where typos in
 * email addresses come from, and a typo in an email address means a real person never receives their
 * invite while a stranger might.
 *
 * Your AI still makes every LaunchSite tool call, still previews before confirming, and still shows
 * you the result. This only prepares the argument.
 *
 * USAGE
 * -----
 *   node normalize-roster.mjs clients.csv
 *   node normalize-roster.mjs clients.csv --platform trainerize --active-only
 *   node normalize-roster.mjs clients.csv --phase-column "Group"
 *
 * Output:
 *   { "chunks": [ { "clients": [...<=100...] } ], "dropped": [...], "summary": {...} }
 *
 * Send each `chunks[i]` to coach_import_clients as-is — WITHOUT `confirm` the first time.
 */
import { readFileSync } from 'node:fs'

const MAX_ROWS_PER_CALL = 100 // coach_import_clients errors above this; it does not truncate.

const NAME_FULL = ['fullname', 'name', 'client', 'clientname', 'member', 'membername', 'athlete']
const NAME_FIRST = ['firstname', 'first', 'givenname', 'forename']
const NAME_LAST = ['lastname', 'last', 'surname', 'familyname']
const EMAIL = ['email', 'emailaddress', 'clientemail', 'login', 'username', 'primaryemail']
const PHONE = ['phone', 'phonenumber', 'mobile', 'cell', 'telephone', 'contactnumber']
const DOB = ['dateofbirth', 'dob', 'birthdate', 'birthday', 'born', 'birth']
const GENDER = ['gender', 'sex']

// Headers that look like dates but are NOT a date of birth. Mapping one of these onto
// date_of_birth puts a 2024 birth date on a real client — wrong in a way that survives for years.
const NOT_DOB = ['joined', 'joindate', 'startdate', 'start', 'created', 'createddate', 'signup',
  'signupdate', 'lastactive', 'lastlogin', 'enddate', 'expiry', 'expires', 'renewal']

// Importing an emergency contact's address makes the emergency contact the client.
const BANNED_CONTACT = ['emergency', 'secondary', 'alternate', 'alternative', 'parent', 'guardian',
  'referrer', 'coach', 'trainer']

// Values that mean "empty". Storing the literal string puts "N/A" on a client record.
const EMPTY_VALUES = new Set(['', '-', '--', 'n/a', 'na', 'none', 'null', 'unknown', 'not set',
  'not specified', '#n/a'])

const PLATFORM_HINTS = {
  trainerize: { statusColumn: ['status'], activeValues: ['active'] },
  truecoach: { statusColumn: ['status', 'state'], activeValues: ['active'] },
  everfit: { statusColumn: ['status', 'connectionstatus'], activeValues: ['active', 'connected'] },
}

const normHeader = h => String(h ?? '').toLowerCase().replace(/[^a-z]/g, '')
const isEmpty = v => v == null || EMPTY_VALUES.has(String(v).trim().toLowerCase())

/** Trim, collapse inner whitespace, and normalise the smart quotes spreadsheets add. */
const clean = v => String(v ?? '')
  .replace(/ /g, ' ')
  .replace(/[‘’]/g, "'")
  .replace(/[“”]/g, '"')
  .replace(/\s+/g, ' ')
  .trim()

/** RFC-4180 CSV parse: handles quoted fields, embedded commas, newlines and doubled quotes. */
function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  const src = text.replace(/^﻿/, '') // Excel writes a BOM

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 1 } else { inQuotes = false }
      } else field += ch
      continue
    }
    if (ch === '"') { inQuotes = true; continue }
    if (ch === ',') { row.push(field); field = ''; continue }
    if (ch === '\r') continue
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue }
    field += ch
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(c => c.trim() !== ''))
}

/** Exact normalised match first, then substring — so `Email` beats `Emergency Email`. */
function findColumn(headers, candidates, exclude = []) {
  const excluded = new Set(headers.filter(h => exclude.some(x => normHeader(h).includes(x))))
  const normed = new Map(headers.map(h => [normHeader(h), h]))
  for (const cand of candidates) {
    const hit = normed.get(cand)
    if (hit && !excluded.has(hit)) return hit
  }
  for (const cand of candidates) {
    for (const [nh, h] of normed) if (nh.includes(cand) && !excluded.has(h)) return h
  }
  return null
}

/**
 * Header match first, preferring a login-ish header; otherwise fall back to whichever column
 * actually holds addresses — never one headed as an emergency or secondary contact.
 */
function findEmailColumn(headers, records) {
  const hit = findColumn(headers, EMAIL, BANNED_CONTACT)
  if (hit) return hit
  let best = null
  let bestScore = 0
  for (const h of headers) {
    if (BANNED_CONTACT.some(b => normHeader(h).includes(b))) continue
    const vals = records.slice(0, 50).map(r => clean(r[h])).filter(v => !isEmpty(v))
    if (!vals.length) continue
    const score = vals.filter(v => v.includes('@') && v.split('@').pop().includes('.')).length / vals.length
    if (score > bestScore) { best = h; bestScore = score }
  }
  return bestScore >= 0.7 ? best : null
}

// ── Arguments ────────────────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2)
const BOOLEAN_FLAGS = new Set(['--active-only'])
const VALUE_FLAGS = new Set(['--platform', '--phase-column'])

const USAGE = `Turn a coaching-platform client export into LaunchSite coach_import_clients rows.

  node normalize-roster.mjs <export.csv> [options]

Options:
  --platform <name>      trainerize | truecoach | everfit — enables that platform's status filtering
  --active-only          Drop rows whose status is not active (exports include archived clients)
  --phase-column <name>  Read current_phase from this header. Only if its values match the
                         coach's own phases — check coach_get_grading_config first.
  --help                 Show this.

Reads one local file and prints JSON to stdout. Makes no network calls, holds no credentials,
and cannot reach LaunchSite — your AI still makes every tool call.

Send each chunk to coach_import_clients WITHOUT confirm first, and read the preview.`

if (argv.length === 0 || argv.includes('--help') || argv.includes('-h')) {
  console.log(USAGE)
  process.exit(0)
}

// Parsed explicitly rather than by "first argument that is not a flag": with a boolean flag in
// front (`--active-only roster.csv`) that heuristic consumes the filename as the flag's value and
// then reports no file was given.
const options = {}
const positionals = []
for (let i = 0; i < argv.length; i += 1) {
  const arg = argv[i]
  if (BOOLEAN_FLAGS.has(arg)) { options[arg] = true; continue }
  if (VALUE_FLAGS.has(arg)) { options[arg] = argv[i + 1]; i += 1; continue }
  if (arg.startsWith('--')) {
    console.error(`Unknown option ${arg}`)
    process.exit(1)
  }
  positionals.push(arg)
}

const csvPath = positionals[0]
const platform = options['--platform'] ?? null
const activeOnly = options['--active-only'] === true
const phaseColumn = options['--phase-column'] ?? null

if (platform && !PLATFORM_HINTS[platform]) {
  console.error(`Unknown --platform ${JSON.stringify(platform)}. Known: ${Object.keys(PLATFORM_HINTS).join(', ')}`)
  process.exit(1)
}

if (!csvPath) {
  console.error('Usage: node normalize-roster.mjs <export.csv> [--platform trainerize|truecoach|everfit] [--active-only] [--phase-column "Group"]')
  process.exit(1)
}

let raw
try {
  raw = readFileSync(csvPath, 'utf8')
} catch (err) {
  console.error(`Could not read ${csvPath}: ${err.message}`)
  process.exit(1)
}

const table = parseCsv(raw)
if (table.length < 2) {
  console.error('The CSV has a header but no data rows.')
  process.exit(1)
}
const headers = table[0].map(h => clean(h))
const records = table.slice(1).map(cells =>
  Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? ''])))

const colFull = findColumn(headers, NAME_FULL, ['first', 'last', 'user', 'file'])
const colFirst = findColumn(headers, NAME_FIRST)
const colLast = findColumn(headers, NAME_LAST)
const colEmail = findEmailColumn(headers, records)
const colPhone = findColumn(headers, PHONE, BANNED_CONTACT)
const colDob = findColumn(headers, DOB, NOT_DOB)
const colGender = findColumn(headers, GENDER)

if (phaseColumn && !headers.includes(phaseColumn)) {
  console.error(`--phase-column ${JSON.stringify(phaseColumn)} is not a header in this file.`)
  console.error(`Headers: ${headers.join(', ')}`)
  process.exit(1)
}
if (!colEmail) {
  console.error('Could not find an email column. Every client needs one — it is their login.')
  console.error(`Headers seen: ${headers.join(', ')}`)
  process.exit(1)
}

const hints = PLATFORM_HINTS[platform ?? ''] ?? {}
const colStatus = activeOnly ? findColumn(headers, hints.statusColumn ?? ['status']) : null
const activeValues = hints.activeValues ?? ['active']

// ── Build ────────────────────────────────────────────────────────────────────────────────────
const clients = []
const dropped = []
const seenEmails = new Set()

records.forEach((record, i) => {
  const rowNumber = i + 2 // row 1 is the header, so this matches what the spreadsheet shows
  const get = col => (col ? clean(record[col]) : '')

  if (colStatus) {
    const status = get(colStatus)
    // Match on WHOLE WORDS, never substrings. `"inactive".includes("active")` is true, so a
    // substring test silently imports every archived client while reporting that it filtered them.
    const words = status.toLowerCase().split(/[^a-z]+/).filter(Boolean)
    if (status && !activeValues.some(a => words.includes(a))) {
      dropped.push({ row: rowNumber, reason: `status is "${status}"`, data: { email: get(colEmail) } })
      return
    }
  }

  let name = get(colFull)
  if (isEmpty(name)) {
    name = [get(colFirst), get(colLast)].filter(p => p && !isEmpty(p)).join(' ')
  }
  const email = get(colEmail)

  if (isEmpty(name)) {
    dropped.push({ row: rowNumber, reason: 'no name', data: { email } })
    return
  }
  if (isEmpty(email) || !email.includes('@')) {
    dropped.push({ row: rowNumber, reason: 'no email', data: { full_name: name } })
    return
  }
  const key = email.toLowerCase()
  if (seenEmails.has(key)) {
    dropped.push({ row: rowNumber, reason: 'duplicate email in this file', data: { full_name: name, email } })
    return
  }
  seenEmails.add(key)

  const client = { full_name: name, email }
  // Optional fields are OMITTED when empty rather than sent blank — a placeholder becomes a real
  // value on a real client record.
  for (const [field, col] of [['phone', colPhone], ['date_of_birth', colDob],
    ['gender', colGender], ['current_phase', phaseColumn]]) {
    const value = get(col)
    if (value && !isEmpty(value)) client[field] = value
  }
  clients.push(client)
})

const chunks = []
for (let i = 0; i < clients.length; i += MAX_ROWS_PER_CALL) {
  chunks.push({ clients: clients.slice(i, i + MAX_ROWS_PER_CALL) })
}

process.stdout.write(`${JSON.stringify({
  chunks,
  dropped,
  summary: { read: records.length, usable: clients.length, dropped: dropped.length, chunks: chunks.length },
  columnsUsed: {
    full_name: colFull ?? [colFirst, colLast].filter(Boolean).join(' + ') ?? null,
    email: colEmail,
    phone: colPhone,
    date_of_birth: colDob,
    gender: colGender,
    current_phase: phaseColumn ?? null,
  },
  reminder: 'Send each chunk to coach_import_clients WITHOUT confirm first, and show the coach the preview.',
}, null, 2)}\n`)
