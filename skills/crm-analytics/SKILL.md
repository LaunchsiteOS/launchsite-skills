---
name: crm-analytics
description: "Answer where a coach's money actually comes from and where it leaks in LaunchSite OS — which acquisition channels close and which produce clients who stay, where deals stall or die, what objections cost the most, and what an automation did to a lead. Also covers restructuring the pipeline safely, which relocates leads if done wrong. Triggers: 'which channel is worth it', 'where do deals drop off', 'why am I losing deals', 'what is going stale', 'is Instagram working', 'what happened to this lead', 'change my pipeline stages'."
---

# Reading the pipeline

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

Five reads, each answering a different question. Pick the one that matches — running all five to
answer one question is four wasted units and a report nobody finishes.

| The coach asked | Tool |
| --- | --- |
| "Which channel is worth it?" "Where do deals drop off?" | `crm_pipeline_analytics` |
| "What's going stale?" "Where do deals get stuck?" | `crm_stage_velocity` |
| "Why am I losing?" | `crm_why_we_lose` |
| "Which channel produces *good* clients?" | `crm_source_outcomes` |
| "What happened to this lead?" "Did an automation do that?" | `crm_recent_audit` |

## The whole book

```
crm_pipeline_analytics
```

Four things in one call: per-source performance (leads, won, lost, win rate, revenue, open
pipeline), the stage-by-stage forecast with each stage's probability-weighted contribution, the
progression funnel showing how far leads get and where they drop, and the last 8 weeks of new
versus won.

Read the **funnel** before the **forecast**. A forecast built on a stage nobody reaches is
arithmetic, not information.

## Volume is not quality

This is the pair that changes decisions, and coaches almost always look at only the first half.

```
crm_pipeline_analytics   → which source produces the most, and closes the most
crm_source_outcomes      → which source produces clients who STAY
```

`crm_source_outcomes` is the post-sale half: per source, **how long those clients actually stayed**,
how many are still active, and an outcome score blending retention, check-in consistency and whether
health grades improved.

**Only clients past their first 90 days are scored.** So a channel switched on two months ago has no
outcome data — and reporting it as "underperforming" is wrong. Say "too new to score".

The finding worth looking for: a source with a high win rate and poor retention is **more expensive
than it looks**. It fills the roster with people who leave, and the coach pays for that twice —
once in acquisition, once in the churn they then have to replace. A source with a lower win rate and
long-staying clients is often the better channel. Volume alone cannot show this.

## Where deals stall and die

```
crm_stage_velocity
```

How long leads in each stage have sat there against **this coach's own median** — not an industry
benchmark, their own history — plus the **silent losses**: open leads far past their stage's usual
pace that nobody has contacted.

Those silent losses are the actionable output. They are not lost, so they do not appear in loss
reporting; they are not scheduled, so they do not appear in the diary. They just sit. Surface them
by name.

```
crm_why_we_lose
```

The objection ledger: every recorded lost reason ranked by **how many deals and how much value** it
cost, the stage those deals usually die in, and the source that produces that objection most.

> **Read out how many losses have NO reason recorded.** The tool reports it deliberately, and it is
> the number that decides whether the rest is trustworthy. "Price is our top objection" means
> something quite different when 12% of losses have no reason than when 70% do. Never present the
> ranking without the coverage.

If coverage is poor, the fix is upstream: `crm_move_lead_stage` requires a `lost_reason` when moving
to a lost stage — see [crm-daily-pipeline](../crm-daily-pipeline/SKILL.md). Better reasons now
produce a usable ledger next quarter.

## What happened to this lead

```
crm_recent_audit    limit, lead_id | lead_name
crm_agent_activity  limit
```

`crm_recent_audit` is the **immutable record** of sensitive and automated activity — who or what did
it, when, and whether it was approved. This is the tool for "did an automation send that?" and "when
did this change?", and it is the honest answer rather than an inference from current state.

`crm_agent_activity` is what the AI agents have done and what they are **waiting on**.

> **A pending item has NOT happened. Say so explicitly.** Reporting a queued message as sent is the
> failure this warning exists for, and the coach has no way to catch it from your summary.

Both are read-only. **Approving or rejecting an agent proposal is done by the coach in
CRM → AI Agents → Agent Logs**, where they can read the full message first. Do not imply you can
approve one from here.

## Restructuring the pipeline

This is the most dangerous operation in the CRM namespace. It **moves real leads**.

```
crm_list_stages              first — you need every existing stage's key
crm_preview_pipeline_change  ALWAYS — read the result to the coach
crm_apply_pipeline           only after both      (destructive)
```

Each stage entry is `{ name*, kind* (open|won|lost), color, replaces }`.

> **`replaces` is the whole safety mechanism.** It carries the key of the existing stage this one
> continues. **Every stage the coach is keeping must have it.** A stage that arrives without
> `replaces` is a NEW stage — and the leads that were in the old one get relocated.
>
> The failure mode: rename "Consult Booked" to "Discovery Call" without `replaces`, and every lead
> sitting in Consult Booked is moved somewhere they were not. Nothing errors. The pipeline looks
> right and the leads are in the wrong place.

So the sequence is not negotiable:

1. `crm_list_stages` — get the exact key of every current stage.
2. Build the proposed list, carrying `replaces` on **every** stage being kept.
3. `crm_preview_pipeline_change` — read-only. Returns what is added, renamed, removed or reordered,
   and **exactly how many leads would be relocated**.
4. **Read that number out to the coach.** If leads would move and the coach did not expect it, the
   `replaces` keys are wrong — go back to step 2 rather than proceeding.
5. `crm_apply_pipeline` only then.

A preview showing zero relocations on a pure rename is what "done correctly" looks like.

## A worked example

> **Coach:** Is Instagram worth it? I'm spending a lot of time on content.

**1. Both halves, not just volume:**

```
crm_pipeline_analytics
crm_source_outcomes
```

**2. Compare them against each other, and say what to do:**

> **Instagram, by volume:** 84 leads in 6 months, 11 won — a 13% win rate, £16,400 booked. Your
> highest-volume source by a distance.
>
> **Instagram, after the sale:** median stay 4.1 months, 3 of 11 still active, outcome score 41.
>
> **Referrals, for contrast:** 19 leads, 9 won — 47% win rate, £14,900. Median stay 11.3 months,
> 8 of 9 still active, outcome score 78.
>
> So Instagram produces nearly all your leads and roughly the same revenue as referrals from four
> times the volume — and those clients leave in a third of the time. You are replacing the Instagram
> roster about three times per referral client.
>
> Two caveats: your paid channel started 7 weeks ago and has no outcome score yet, too new to
> judge. And 38% of your losses have no reason recorded, so the objection ledger under this is
> partial.
>
> The content isn't wasted — it is your top of funnel. But the hours would return more in a referral
> ask to those 8 long-staying clients than in more reach.

**3. Then act.** `crm_create_task` for the referral asks;
[crm-workflows-and-agents](../crm-workflows-and-agents/SKILL.md) to automate the ask; and record
the finding with `coach_remember_about_coach`
([teach-your-methodology](../teach-your-methodology/SKILL.md)) so it shapes advice from now on.

## Related

- [crm-daily-pipeline](../crm-daily-pipeline/SKILL.md) — the daily work these findings redirect
- [import-crm-leads](../import-crm-leads/SKILL.md) — lead sources, which make all of this possible
- [crm-workflows-and-agents](../crm-workflows-and-agents/SKILL.md) — automating the fix
