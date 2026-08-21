---
name: teach-your-methodology
description: "Teach LaunchSite OS how a coach actually works, so the AI stops giving generic advice — standing rules, programming philosophy, per-client facts, and team standards. Covers the three memory scopes (client, coach, team), what belongs in each, how memory is recalled, and how to correct or retire something that is no longer true. Triggers: 'remember that', 'I always do X', 'never program Y for her', 'that's not how I coach', 'make it sound like me', 'stop suggesting that', 'our team always'."
---

# Teaching the AI how this coach works

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

This is the highest-leverage skill in the repo and the least obvious. Every other skill gets better
in proportion to how much of the coach's methodology is written down — a plan builder that knows
"never programs fasted cardio" produces something they can send, and one that does not produces
something they have to rewrite.

**Memory is not a transcript.** It is the small set of durable things that should still be true in
six months. Saving everything is the same as saving nothing, because retrieval then returns noise.

## Three scopes, and picking the wrong one is the common mistake

| Tool | Scope | Use it for |
| --- | --- | --- |
| `coach_remember` | **One client** | Facts and events about that person |
| `coach_remember_about_coach` | **This coach, all clients** | How *they* coach — philosophy, standing rules |
| `coach_remember_for_team` | **Every coach on the team** | Shared standards and methods |

The test is **"who does this stay true for?"**

- *"Responds badly to high training volume"* → that client. `coach_remember`.
- *"I always fix sleep before opening a deficit"* → this coach, every client.
  `coach_remember_about_coach`.
- *"We run a two-week intake phase before programming"* → the whole team.
  `coach_remember_for_team`.

Getting this wrong is quietly expensive in both directions. A coach-wide rule saved onto one client
never fires for the other ninety. A single client's quirk saved coach-wide starts shaping advice for
everyone.

**Team memory reaches other people's assistants.** Every teammate reads it on every surface. Only
offer it when the coach is plainly describing a team standard, and say what it means before you
write it — *"this will apply for everyone on the team, not just you"*. When in doubt, use
`coach_remember_about_coach`; promoting it later is easy, and unpicking a wrong team standard from
five coaches' conversations is not.

## Client memory: `fact` versus `episode`

`coach_remember` takes a `kind`:

- **`fact`** — stable traits and preferences. *"Travels every July."* *"Hates rowing."* *"Shift
  worker, nights Tue–Thu."* True until something changes.
- **`episode`** — a dated event or takeaway. *"Switched to a PPL split."* *"Reported left-knee
  pain."* True *of a moment*, and it stays interesting because of when it happened.

`title` is required and is what retrieval matches on, so make it the searchable sentence. `detail`
carries the reasoning. `tags` help grouping.

```json
{
  "client_id": "...",
  "kind": "fact",
  "title": "Responds badly to high training volume",
  "detail": "Two attempts at 20+ sets per muscle group per week both ended in a stall and disrupted sleep. 12-14 sets holds progress.",
  "tags": ["programming", "recovery"]
}
```

**The title carries the claim; the detail carries the evidence.** A title of "Volume" retrieves for
everything and tells you nothing.

## What is worth remembering

Save it when it is **durable**, **decision-changing**, and **not already in the data**.

That last clause is the one people miss. The client's weight is in their check-ins. Their current
program is on their plan. Their labs are in their labs. **Re-recording data as memory creates a
second copy that goes stale silently**, and the stale copy is the one that reads as authoritative
later.

| Worth saving | Not worth saving |
| --- | --- |
| "Won't train Fridays — religious observance" | "Weighed 168 this week" (it's in the check-in) |
| "Prefers blunt feedback, no compliment sandwich" | "Said thanks for the plan" |
| "Coach never programs fasted cardio" | "Coach asked about fasted cardio once" |
| "Deload every 5th week, not 4th" | "Client was tired on Tuesday" |

If you cannot name a future decision it would change, do not save it.

## Confirm before you write

All three memory tools propose the memory and **the coach confirms it**. So:

- **Say it back in the words you are about to store**, not a paraphrase of your paraphrase.
- Offer the scope explicitly: *"Save this for Dana only, or as a rule for all your clients?"*
- Never save a memory a coach did not actually assert. Inferring "she seems to prefer mornings" from
  three check-ins and storing it as a fact turns your guess into their record.

## Reading memory back

Memory surfaces automatically alongside client context on the surfaces that use it. To search
deliberately:

```
coach_search_knowledge_base   query, client_id, match_count (default 5, max 10)
```

**Pass `client_id` whenever a client is in scope.** Without it the search silently excludes every
client-bound document — including that client's AI Memories folder — and answers confidently from
less than the coach has. Results marked `for_this_client: true` are standing instructions and
outrank anything general.

## Correcting and retiring

```
coach_update_memory    note_id, title, detail       (destructive — overwrites)
coach_forget_memory    note_id                       (destructive — trash for 30 days)
```

Both are **destructive**, and both take a `note_id` you must have actually seen.

**Never guess a note id.** Find the exact note in recalled memory context first. A guessed id either
errors or edits an unrelated memory, and the second failure is silent.

When a fact stops being true, prefer **updating** it over forgetting it — *"Travels every July"*
becoming *"Stopped travelling for work in 2026"* keeps the history that explains old programming
decisions. Forget is for things that were wrong, not things that changed.

`coach_forget_memory` moves **one** note to trash for 30 days. It is not a way to clear a category;
there is no bulk forget, deliberately.

## A worked example

> **Coach:** Dana's knee flared up again on lunges. Third time. I'm done with them for her — and
> honestly I never program single-leg loading for anyone with a knee history, I go to split squats
> with a heel wedge.

Two different things were said. They belong in two different scopes.

**1. The client's event** — dated, specific to Dana:

```json
coach_remember {
  "client_id": "<Dana's id>",
  "kind": "episode",
  "title": "Third knee flare-up from lunges — lunges removed",
  "detail": "Left knee flared on lunges for the third time. Removed from her programming rather than regressed.",
  "tags": ["injury", "programming"]
}
```

**2. The coach's standing rule** — applies to everyone:

```json
coach_remember_about_coach {
  "title": "No single-leg loading for clients with a knee history",
  "detail": "Substitutes split squats with a heel wedge instead of lunges or step-ups whenever a client has any knee history."
}
```

Then say what you did and what changes because of it:

> Saved both — the flare-up on Dana's record, and the single-leg rule as a standing rule across all
> your clients, so I'll apply it when I build programs from now on. Want the team to inherit that
> rule too, or keep it yours?

**Do not save a third memory recording that you saved two memories.** That sounds obvious and is a
real failure mode in long sessions.

## Where this pays off

| Skill | What memory changes |
| --- | --- |
| [build-client-plans](../build-client-plans/SKILL.md) | Programs respect standing rules without being told each time |
| [weekly-check-in-review](../weekly-check-in-review/SKILL.md) | Replies sound like the coach, not like a model |
| [review-bloodwork](../review-bloodwork/SKILL.md) | Analysis is read through their methodology |
| [build-templates](../build-templates/SKILL.md) | Templates default to how they actually program |

A coach who spends twenty minutes on this once gets a different product for the rest of the year.
It is worth saying so.
