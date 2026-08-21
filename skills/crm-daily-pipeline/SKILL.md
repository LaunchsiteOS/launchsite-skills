---
name: crm-daily-pipeline
description: "Work a coach's sales pipeline in LaunchSite OS day to day — who to chase now, what is booked, which leads are going cold, moving leads between stages, setting follow-ups and priorities, logging notes, reviving lost leads, and clearing the Coach Review queue. Triggers: 'what should I do today', 'who do I need to call', 'my pipeline', 'move her to closed won', 'follow up next Tuesday', 'which leads are going cold', 'what is waiting on me', 'can I take more clients'."
---

# Working the pipeline

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

## The daily pass, in order

Four reads, four units, and they do not overlap:

```
crm_todays_priorities   ranked worklist for TODAY — plus anything overdue
crm_pending_review      drafted messages waiting on the coach to approve
crm_upcoming_agenda     tomorrow onward + open leads with NO next step at all
crm_capacity            can this coach actually take the work on
```

`crm_todays_priorities` is the same ranked list the CRM dashboard shows — who needs the coach now,
why, when it was due, and the recommended next action. **Start here**, and do not rebuild it out of
`crm_search_leads`; you would be reimplementing the ranking badly and spending more units doing it.

The split matters: **today and overdue belong to `crm_todays_priorities`; tomorrow onward belongs to
`crm_upcoming_agenda`.** Calling both and merging them yourself produces duplicates.

The most valuable thing in `crm_upcoming_agenda` is not the diary — it is the list of **open leads
with no next step scheduled at all**. Those are the ones about to go cold silently, and nothing else
surfaces them.

## The Coach Review queue is a real approval step

`crm_pending_review` shows AI- and workflow-drafted messages, and sensitive disclosures, that **will
not send until the coach approves them**.

This is worth being precise about, because it is the one exception to a rule stated everywhere else
in this repo. Ordinary tool calls have no second confirmation inside LaunchSite — the AI client's
permission prompt is the only gate. **But a message sitting in Coach Review is genuinely held**, and
it is where the answer to "why hasn't that gone out yet?" usually lives.

Check it in the daily pass. A queue nobody looks at is a client waiting on a reply that was written
days ago.

## Capacity before ambition

```
crm_capacity
```

Open deals and their value against **remaining client slots on the plan**, how many of those deals
are likely to close **at this coach's own win rate**, and consults booked in the next 30 days.

Two things to respect:

- **It refuses to give a verdict until there is closed history to judge against.** That refusal is
  correct and you must not paper over it with your own estimate. A win rate invented from four
  deals is worse than no number.
- Remaining **seats** are a hard constraint. A coach with six slots and nineteen likely closes has a
  problem that no amount of pipeline work solves — say so.

## Finding and moving leads

```
crm_search_leads    find them
crm_get_lead        the full record
crm_move_lead_stage lead_id | lead_name, stage*, lost_reason     (destructive)
```

Every lead-facing write takes **either `lead_id` or `lead_name`**. Prefer the id from a search —
a name is convenient and ambiguous, and two leads called "Sarah" is not unusual.

**Moving to a LOST stage requires a `lost_reason`.** Not a formality: `crm_why_we_lose` is built
entirely out of these, so a vague reason is a number the coach cannot act on later. Push for
something specific — "price", "went with a competitor", "timing, revisit Q3" — rather than accepting
"not interested".

`crm_list_stages` first if you are unsure what the coach's stages are called. Stage names are
per-coach.

## Keeping leads warm

```
crm_set_follow_up      lead, at              set or CLEAR the next chase date   (destructive)
crm_set_lead_priority  lead, priority*       normal | high                      (destructive)
crm_log_lead_note      lead, note            what was said
crm_reengage_lead      lead                  bring a LOST lead back into play   (destructive)
crm_create_task        a piece of work with a due date
```

- **`crm_set_follow_up` also clears.** Omitting `at` removes the date rather than leaving it — do
  not use it as a no-op.
- **`priority: high` is only useful while it is rare.** A pipeline where everything is high priority
  ranks identically to one where nothing is. If a coach asks to flag many leads at once, say that.
- **`crm_reengage_lead` returns a lost lead to an open stage** and, when eligible, enters it into
  the win-back automation. That second half means a message may go out — tell the coach before
  running it, not after.
- **Log the note.** A call that happened and was not written down did not happen, as far as every
  other tool here is concerned.

All of these are marked destructive because they **overwrite** state that already exists — a
follow-up date, a priority, a stage. None of them append.

## Tasks

```
crm_list_tasks · crm_create_task · crm_update_task · crm_complete_task
```

A task is work with a due date, distinct from a follow-up date on a lead. Use follow-ups for "chase
this person"; use tasks for "write the proposal".

## A worked example

> **Coach:** What am I doing today?

**1. Read the four, in one pass:**

```
crm_todays_priorities
crm_pending_review
crm_upcoming_agenda
crm_capacity
```

**2. Report it as a worklist, not a data dump.** Lead with what is late, name the people, and put
the recommended action next to each — the coach should be able to start at the top and work down:

> **Overdue (3)**
> - Sarah Nolan — follow-up was due Friday. Booked a consult, never confirmed. Call.
> - James Reid — proposal sent 9 days ago, no reply. Second chase.
> - Amara Osei — asked for pricing on the 4th. Nothing sent yet.
>
> **Today (2)** — consult with Tom Bray at 14:00; follow-up due on Priya Raman.
>
> **Waiting on you (1)** — a workflow-drafted reply to James Reid is sitting in Coach Review and
> won't send until you approve it. Worth clearing before you chase him again, or he gets two
> messages.
>
> **Going cold (4)** — four open leads have no next step scheduled at all: [names]. These are the
> ones that disappear quietly.
>
> **Capacity** — 11 open deals, 4 likely to close at your win rate, 6 client slots left. You have
> room.

That Coach Review catch is the kind of thing that only shows up if you read the queue before acting.

**3. Then act on what the coach says**, one lead at a time, telling them what each write does:

> Setting Sarah's follow-up to tomorrow 09:00 and flagging her high priority. Both overwrite what's
> on her record now.

## Related

- [import-crm-leads](../import-crm-leads/SKILL.md) — getting leads in, with attribution intact
- [crm-analytics](../crm-analytics/SKILL.md) — why the pipeline behaves the way it does
- [crm-workflows-and-agents](../crm-workflows-and-agents/SKILL.md) — automating the chasing
- [onboard-a-new-client](../onboard-a-new-client/SKILL.md) — when a lead converts, close the loop
