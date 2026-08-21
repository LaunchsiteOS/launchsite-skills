---
name: migrate-clients
description: "Move a coach's client roster into LaunchSite OS from another coaching platform — Trainerize, TrueCoach, Everfit, My PT Hub, Kahunas, a spreadsheet, or anything else. Handles reading the export, mapping its columns, chunking to the 100-row limit, previewing before anything is created, and confirming. Triggers: 'import my clients', 'migrate my roster', 'move my clients over', 'switching from Trainerize', 'coming from TrueCoach', 'bring my clients in', 'bulk add clients'."
---

# Moving a roster into LaunchSite

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

**What confirming does:** `coach_import_clients` with `confirm: true` provisions a real login for
every new person and **emails each of them** a welcome with their intake link. This is a migration
that reaches the coach's clients' inboxes. It cannot be undone, and it is why the preview step
below is not optional.

## Before you touch the export

**Ask the coach whether their clients know they are moving.** A welcome email from an unfamiliar
platform is how a good migration turns into twenty confused replies. If they have not told them
yet, offer to import in stages, or to wait.

## Step 1 — Read the coach's phases

```
coach_get_grading_config
```

`current_phase` on an imported row must be one of **this coach's own phases**. Anything else is
rejected. If the export has no usable phase column, omit the field entirely — everyone lands in the
coach's entry phase, which is the right default.

## Step 2 — Get the rows

**If you can read files** (Claude Code, Claude Desktop with the folder available): read the export
directly. Do not ask the coach to reformat anything or paste a spreadsheet into chat.

**If you cannot** (claude.ai without file access): ask them to paste the roster in — any shape.
Columns, a list, an email thread. Read it yourself.

**If they have a CSV they would rather upload than paste:** LaunchSite's own **Data Upload** page
takes files and shows a review table. MCP has no file transport, so that page is the better route
for a big messy export. Say so rather than struggling.

See [`references/platform-columns.md`](references/platform-columns.md) for what each platform's
export actually calls these fields.

## Step 3 — Normalize

Each row becomes:

```json
{
  "full_name": "Dana Whitfield",
  "email": "dana@example.com",
  "phone": "+1 555 0142",
  "date_of_birth": "1991-04-02",
  "gender": "female",
  "current_phase": "Build"
}
```

- **`full_name` and `email` are required.** A row missing either is *reported as failed*, never
  invented and never guessed from the other. "d.whitfield@" is not a name.
- Exports usually split the name — join `First Name` + `Last Name` into one `full_name`.
- `date_of_birth` takes any common format; it is normalised server-side. Do not reformat it
  yourself and risk turning `03/04/1991` into the wrong month.
- Everything except name and email is optional. **Leave a field out rather than filling it with a
  placeholder** — `"unknown"` becomes a real value on a real client record.

Tell the coach about rows you had to drop, with the reason. Do not silently skip them.

## Step 4 — Chunk to 100

`coach_import_clients` takes a **maximum of 100 rows** and **errors above it** — it does not
truncate, so nothing is lost, but the call fails outright. Split into batches of 100 and run them
one at a time, preview-then-confirm each.

Budget note: each preview is a write (2 units) and so is each confirm. A 400-client roster is 8
calls and 16 units — trivial. The reads around it are what add up; do not re-list the roster
between batches.

## Step 5 — Preview

Call **without `confirm`**:

```json
{ "clients": [ ...up to 100 rows... ] }
```

Nothing is created. Show the coach what came back, in full:

- how many rows parsed
- how many are **new**
- who is **already on the roster** (these are skipped, never duplicated)
- rows that **failed**, and why
- **client seats remaining on their plan**

**Stop here.** The seat count is the one that catches people out: a coach on a 50-seat plan
importing 80 clients needs to know before the emails go out, not after.

## Step 6 — Confirm

Only once the coach has actually looked, re-send the same rows with `confirm: true`.

Say what is about to happen first — *"this creates 63 logins and emails 63 people right now"* — and
then do it. Report what came back honestly, including anything that failed.

## After the roster

Past check-ins are a **separate job** with a sharper edge:
[migrate-check-in-history](../migrate-check-in-history/SKILL.md). Do the roster first — history
rows are matched to clients by email and fail if the person is not there yet.

Sales leads that never became clients belong in the CRM instead:
[import-crm-leads](../import-crm-leads/SKILL.md).

## The optional script

[`scripts/normalize-roster.mjs`](scripts/normalize-roster.mjs) reads an export CSV and prints
ready-to-send JSON in 100-row chunks. Node standard library only, no `npm install`, reads one file,
**makes no network calls and cannot reach LaunchSite** — you still make every tool call yourself. It
exists because hand-transcribing 300 rows through a model is where typos in email addresses come
from, and a typo in an address means a real person never gets their invite while a stranger might.

```bash
node scripts/normalize-roster.mjs clients.csv --platform trainerize --active-only
```

It reports which column it used for each field, and every row it dropped with the reason. **Read
that back to the coach** — especially `columnsUsed`, which is where a wrong guess shows up.

Everything in this skill works without it.
