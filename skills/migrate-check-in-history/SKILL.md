---
name: migrate-check-in-history
description: "Backfill a client's past check-ins into LaunchSite OS from a previous platform, a spreadsheet, or a coach's own records — weights, measurements, sleep, energy, adherence and any other tracked column. Covers reading the coach's configurable field ids first, which is what stops the answers being silently discarded. Triggers: 'import my check-in history', 'backfill check-ins', 'bring the old progress data over', 'import weigh-ins', 'historical check-ins', 'their old measurements'."
---

# Backfilling check-in history

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

This tool has two properties nothing else on the surface has. Both are covered below, and getting
either wrong is quiet rather than loud.

**The clients must already exist.** Rows are matched by email and a row whose email is not on the
roster fails — it does not create anybody. Run [migrate-clients](../migrate-clients/SKILL.md) first.

## The silent failure

`coach_import_check_in_history` accepts each answer as a key on the row, keyed by that field's
**`id`**. The set of fields is **configurable per coach**. A value sent under an id this coach does
not use is **dropped with no error** — the call succeeds, reports the rows as imported, and the
check-ins arrive carrying nothing but a date.

So the first call is always:

```
coach_get_check_in_history_fields
```

It returns this coach's columns with each one's `id`, label and unit. Build every row against those
ids. **Never assume `weight`, `sleep`, or any other plausible-looking key.**

If the export has a column that does not correspond to any of the coach's fields, say so and ask —
either they add the field in LaunchSite first, or that column does not come across. Do not map it to
the nearest-looking id and hope.

## The overwrite

This tool is marked **destructive**, and that is not decoration. It **upserts** on the client and the
check-in's import key, so re-running an import **replaces the check-in already filed for that day**
rather than adding a second one.

That is what makes it safe to retry a failed batch. It is also what makes it dangerous to run twice
with different data — the second run wins, and the first is gone.

**Say this before the first call, not after.** If the coach has already entered any of these
check-ins by hand, importing over them replaces their work.

**There is no preview.** Unlike `coach_import_clients`, the first call writes. Get the shape right
before you send it.

## Procedure

1. `coach_get_check_in_history_fields` — read the ids.
2. Confirm the roster is in place. If the coach has not migrated clients yet, stop and do that.
3. Read the export. Map each column to a field `id`, and **show the coach your mapping** before
   sending anything — this is the moment a wrong guess is cheap to fix.
4. Build rows:

```json
{
  "email": "dana@example.com",
  "submitted_at": "2026-05-04",
  "<field id>": 168.4,
  "<another field id>": 7
}
```

`email` and `submitted_at` are required. `submitted_at` takes any common date format.

5. Chunk to **100 rows per call** and send them one batch at a time.
6. Report what came back per batch, including failed rows and why.

## Getting the units right

The field list gives each column's unit. The export may not use the same one.

**Do not convert silently.** If the coach's `weight` field is in kg and the export is in lb, say so
and ask. A roster of clients whose historical weights are all 2.2× too high looks like real data,
plots a real trend line, and is discovered weeks later.

The same applies to anything with a scale — a 1–5 energy score imported into a 1–10 field is not
wrong-looking, just wrong.

## Verify one before you do all

After the first batch, read one client back:

```
coach_get_check_ins   (client_id from coach_search_clients)
```

Confirm the values actually landed on the fields you expected, not just that the dates are there.
That single read is the difference between finding a mapping mistake at 20 rows and at 2,000.
