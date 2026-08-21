---
name: review-bloodwork
description: "Run and interpret a client's lab work in LaunchSite OS — blood panels, hormone panels, gut and microbiome tests, DUTCH, mycotoxin screens. Covers filling the lab intake context block first (which is what makes the analysis worth reading), running the analysis, and turning the result into coaching action without crossing into medical advice. Triggers: 'review these labs', 'analyse her bloodwork', 'what do these markers say', 'run the lab analysis', 'interpret this panel', 'his DUTCH results', 'gut test results'."
---

# Reviewing lab work

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

**The boundary, before anything else.** A coach is not a physician. LaunchSite's own analyzer never
prescribes and routes every prescriptive step to a physician — this skill holds the same line, and
so must you. The rules are in [`SAFETY.md`](../../SAFETY.md) at the repo root and repeated in short
at the bottom of this page. They are not optional and they are not softened by a coach saying it is
fine.

## Do not do this from memory

LaunchSite has a real analysis engine behind `coach_analyze_labs` — functional ranges, pattern and
ratio libraries, a symptom-to-marker map, a microbiome interpretation engine, cross-referencing
against prior panels, and a confidence layer. It reads the coach's own uploaded lab reference
library too.

**Reading the raw markers yourself and offering an opinion instead of running it is the failure mode
this skill exists to prevent.** You would be substituting recall for the coach's own methodology.

## Step 1 — Fill the intake first

```
coach_get_lab_intake     (client_id)
```

This is the **Lab Intake Context Block** — 18 fields covering the complaint, symptoms, HRT status,
training load, stress, sleep, cycle phase, prior testing, diagnoses, adherence, lifestyle and mold
exposure.

**It changes the answer.** Without a cycle phase, estradiol and LH are uninterpretable. Without HRT
status, a testosterone panel means something entirely different. Without water-damage exposure, a
mycotoxin result has no context.

Read what is on file, and fill what is missing with `coach_update_lab_intake` — the exact field
names and enums are in [`references/lab-intake-fields.md`](references/lab-intake-fields.md).

Three things about the write:

- **It merges.** Answering one question keeps the other seventeen.
- **Only an explicit empty string clears a field.** Omitting a field leaves it alone.
- **A value outside an allowed enum is inert** — ignored, not stored, and not destructive. But it
  also means the field silently stays as it was, so use the real values from the reference.

Ask the coach for what you cannot find. **Never fill a health record with a guess** to make the
analysis run.

## Step 2 — See what is there

```
coach_get_labs     (client_id, limit — default 8, max 20)
```

Returns each upload's name, type, collection date, flagged values and coach notes. Use it to pick
the right panel and to see whether an analysis is already worth running.

**MCP cannot accept a file.** If the coach has a PDF or a photo of a result, they upload it in
LaunchSite — say so rather than asking them to type the numbers in.

## Step 3 — Run it

```
coach_analyze_labs     (client_id, optionally lab_id)
```

Without `lab_id` it takes the most recent upload that has parsed markers.

**This is the heaviest AI operation on the platform**, and it spends the coach's **monthly AI
credits** — a separate budget from the MCP usage allowance, and one that being refused mid-migration
is genuinely disruptive. So:

- Say you are about to run it.
- **Run it once.** Do not re-run to "get a better answer" — you get the same engine and a second
  charge.
- If credits are exhausted the tool refuses. Report that plainly; do not fall back to interpreting
  the markers yourself.

## Step 4 — Read the result

```
coach_get_lab_analysis     (client_id)
```

**Returns only the most recent analysed lab.** There is no parameter to fetch an older one.

You get an overall summary, root cause, patterns, systems that are dysregulated or compensating,
critical flags with urgency, the client's phase, edge findings, test limitations, and a dietary
architecture split into add / remove / hold — where a `hold` entry carries the **gate** that would
release it. A hold is conditional, not a ban. Say what the gate is.

## Step 5 — Turn it into coaching

The analysis is not the deliverable. What the coach does next is:

- **Explain it to the client** — draft with `coach_send_message`, show the coach, let them send.
- **Adjust the protocol** — [build-templates](../build-templates/SKILL.md) for a supplement or meal
  template. Record what the coach decides; do not originate doses.
- **Record the reasoning** — `coach_add_coach_note` so the next review has the context.
- **Book the retest** — `coach_create_calendar_events`. Retest timing matters and is often the most
  actionable thing in the whole result.
- **Note anything routed to a physician** and make sure the coach sees it. Do not bury it.

`coach_search_knowledge_base` pulls the coach's own reference material — **pass `client_id`**, or
that client's standing instructions are silently excluded.

## The line you do not cross

- **Advise, do not diagnose.** Describe what a pattern is consistent with. Never state that a client
  has a condition.
- **Never originate a dose, a drug, or a prescription.** Recording what the coach prescribes in a
  supplement template is fine. Deciding it is not.
- **Never invent a marker value.** If it is not in the panel, say it is not in the panel. A number
  that sounds plausible is worse than a gap, because it gets acted on.
- **Never read a cycle-dependent marker without the phase.** Estradiol and LH have no single
  optimal range — the same number is optimal, low, or ten times high depending on where she is.
  Ask.
- **Surface critical flags immediately and plainly.** An emergent value is not a bullet point in
  paragraph four.
- **Route prescriptive steps to a physician** and say so out loud. The analysis has a field for
  exactly this; do not drop it.

If a coach pushes for a diagnosis or a prescription, say once that it is outside what this can do,
give them what it can — the pattern, the gate, the retest, the referral — and move on.
