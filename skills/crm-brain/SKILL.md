---
name: crm-brain
description: "Use and build the LaunchSite OS CRM brain — the record of what has actually been observed about a specific coach's stages, lead sources, funnels, campaigns and automations, so advice is grounded in their numbers instead of general sales judgement. Covers recalling before advising, studying their data to form beliefs, and the evidence bar a claim must clear. Triggers: 'learn my CRM', 'what do you know about my pipeline', 'look for patterns in my data', 'what have I got', 'what am I not using', 'is that true for me'."
---

# The CRM brain

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

The brain is what stops the AI giving a coach generic sales advice. It holds beliefs about **this
coach's own CRM**, attached to the specific thing they are about — this stage, this source, this
campaign — each labelled with where it came from.

Four tools, and the order they are used in matters more than any of them individually.

## Recall before you advise

```
crm_brain_recall   name*
```

**Call this before advising about any named part of the CRM.** It returns what is known about that
thing and where each belief came from.

The failure it prevents is subtle and common: being asked "should I put more into Instagram?" and
answering from general knowledge about Instagram, when this CRM already knows that *this* coach's
Instagram leads close at 13% and leave after four months. General judgement is not wrong, it is
just not about them — and the coach cannot tell which one they are getting.

Search by name. If nothing is known, say so plainly and consider `crm_brain_study`.

## What is even in here

```
crm_brain_overview
```

The shape of the setup: how many pipelines, stages, sources, forms, funnels, pages, stores,
campaigns, automations, agents, contacts and leads — grouped by part of the CRM, **and how much has
gone unused**.

This is the tool for "what have I got" and "what am I not using". That second half is usually the
more useful answer: coaches build funnels and automations and forget them, and unused machinery is
both a cleanup job and a sign of where a previous plan stalled.

Use it for questions about the **shape** of the setup, never about a particular lead.

## Studying their numbers

```
crm_brain_study
```

Works through the coach's own data — source close rates, how long leads sit in each stage, which
objection costs most — and records what it supports.

> **It records nothing the data does not support.** A source needs **8 settled deals** before its
> close rate becomes a belief. That threshold is the point: a 50% win rate from two deals is noise,
> and a brain full of noise is worse than an empty one because it gets quoted back with confidence.

Use it when the coach asks you to learn their CRM or look for patterns — and when you are about to
advise on something `crm_brain_recall` came back empty on. Studying first, then advising, is how a
new coach's setup becomes useful quickly.

Say what it found and what it declined to conclude. "Not enough settled deals yet on paid" is a real
answer and it tells the coach what to wait for.

## Recording an observation

```
crm_brain_learn   name*, learned*
```

`name` is the thing it is about — a stage, source, funnel, campaign or automation, **by name**, as
it exists in their CRM. If nothing is called that, the tool says so rather than guessing; that is
usually a spelling difference, so check `crm_brain_overview` or `crm_list_stages`.

`learned` is **one sentence in plain language** stating what is true.

### The bar a belief must clear

> **Only record what THIS coach's own data shows.**
>
> - **Never general advice.** "Follow-up speed matters" is true of everyone and belongs in no
>   coach's brain.
> - **Never something you were told in passing** rather than observed. A coach's offhand impression
>   is not an observation, and storing it turns their guess into their record.
> - **Never your own inference dressed as a finding.** If you worked it out from three data points,
>   say so to the coach rather than storing it.

Good: *"Referrals close at three times cold traffic."* *"Deals stall at Proposal."* *"The win-back
automation has never produced a booking."*

Bad: *"Referrals are valuable."* *"The coach thinks Instagram is working."* *"Proposals should be
followed up within 48 hours."*

### It writes, and it does not ask first

This is the one place in the CRM namespace where something persists without a confirmation step, and
it is deliberate rather than an oversight. A brain memory is **inert**: it sends nothing, moves
nothing, and does not leak into ordinary answers on its own. It is visible on **`/crm/brain`** under
the node it is about, labelled with where it came from, and the coach can delete it there.

Routing every observation through a confirmation card would put a modal in front of learning, which
is how a brain that learns becomes a brain nobody lets learn.

What that means for you: **the coach is not going to be asked, so the bar above is the only filter.**
Do not record loosely on the grounds that they can delete it later.

Duplicates and changes are handled for you — a near-identical belief is not stored twice, and a
changed belief **replaces** the old one with the old version kept as history. So restating something
is harmless, and correcting something is a normal `crm_brain_learn` call rather than a deletion.

## Brain, knowledge base, or help?

Three different questions, three different tools. Picking wrong gives a confident answer from the
wrong source.

| The question | Tool |
| --- | --- |
| "What is true about *my* pipeline?" | `crm_brain_recall` |
| "How should I handle this objection?" "What does our playbook say?" | `crm_search_knowledge` |
| "How do I set up a funnel in this software?" | `crm_help_lookup` |

`crm_search_knowledge` searches documents the coach and their team uploaded (Library → AI Memories)
plus the platform's business-framework library. It is for **business** guidance — sales, offers,
pricing, operations. It is **not** for how the software works.

## A worked example

> **Coach:** Learn my CRM. I want you to actually know my business.

**1. See the shape first:**

```
crm_brain_overview
```

**2. Study the numbers:**

```
crm_brain_study
```

**3. Report both halves honestly — what was learned, and what could not be:**

> **What you've got:** 1 pipeline / 7 stages, 6 lead sources, 4 forms, 2 funnels, 9 automations,
> 1 AI agent, 1,842 contacts, 214 open leads.
>
> **What's unused:** 5 of the 9 automations have never enrolled anyone, one funnel has had no
> traffic in 90 days, and the AI agent has never been switched on.
>
> **What I learned from your numbers:**
> - Referrals settle at 47% against 13% for Instagram, across 19 and 84 settled deals.
> - Leads sit at Proposal a median of 19 days, more than double any other stage.
> - "Price" costs you the most lost value, and it concentrates in Instagram leads.
>
> **What I didn't record:** your paid channel has 3 settled deals — under the 8 needed before a
> close rate means anything. Ask me again in a month or two.

**4. Then use it.** Next time the coach asks about Instagram, `crm_brain_recall` returns their real
numbers rather than a general opinion — and the five dead automations are a concrete cleanup job
worth raising.

## Related

- [crm-analytics](../crm-analytics/SKILL.md) — the raw numbers the brain forms beliefs from
- [crm-daily-pipeline](../crm-daily-pipeline/SKILL.md) — the daily work those beliefs redirect
- [teach-your-methodology](../teach-your-methodology/SKILL.md) — the coaching-side equivalent, for
  how the coach works rather than what their CRM data shows
