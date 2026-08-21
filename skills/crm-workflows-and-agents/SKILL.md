---
name: crm-workflows-and-agents
description: "Build lead automations and AI prospect agents in LaunchSite OS — nurture sequences, win-back campaigns, no-show follow-ups, booking and qualifying agents — and enroll leads into them one at a time or in bulk. Covers the trigger and step vocabulary, the least-privilege rule for agents, and the three safety defaults that mean nothing reaches a lead until the coach switches it on. Triggers: 'build me an automation', 'nurture sequence', 'follow up automatically', 'win back cold leads', 'AI agent to book calls', 'automate my follow-ups', 'enroll these leads'."
---

# Automations and AI agents

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

These tools reach **prospects** — people who have not bought and who did not agree to be in a
sequence. That is a different risk from anything client-facing, and the three defaults below exist
because of it.

## Three safety properties. Say them out loud.

1. **A workflow is saved PAUSED.** It does nothing until the coach reads it and switches it on.
2. **An agent is created switched OFF and in Draft**, whatever you ask for. Draft means everything
   waits for the coach.
3. **Every email step stops in Coach Review before anything sends.** Even in a running workflow,
   even from an agent.

Tell the coach these when you propose one. Coaches are — rightly — nervous about automation talking
to prospects in their name, and the honest answer is reassuring. **Never imply a workflow you just
built is live.** It is not.

## Look before you build

```
crm_list_workflows   name, key, what enrolls a lead, step count, on/off
crm_list_agents      name, goal, on/off, Draft or Auto, permitted actions, channels
crm_list_stages      exact stage names — they are per coach
crm_list_labels      exact label names
```

Labels, forms, resources and contract templates are **referenced by name** in workflow steps, so
they must exist first and be spelled the coach's way. A step naming a label that does not exist is a
step that does nothing.

And coaches accumulate near-duplicate automations. If something close already exists, offer to
enroll into it rather than building a ninth nurture sequence.

## Building a workflow

```
crm_build_workflow   name*, trigger*, trigger_config, settings, steps*, description
```

The full trigger and step vocabulary is in
[`references/workflow-vocabulary.md`](references/workflow-vocabulary.md) — **read it rather than
guessing an enum**, because a value outside the allowed set is dropped and the workflow saves
looking almost right.

The shape in brief:

- **`trigger`** — one of 14, from `lead_created` to `no_activity` to `manual`.
- **`trigger_config`** — the trigger's parameters: which `stage`, how many `days`, which `label`.
- **`settings`** — `exit_on_reply`, `exit_on_closed`, `max_sends_per_week`.
- **`steps`** — the ordered sequence. 15 kinds, covering email drafts, waits, conditions, labels,
  stage moves, tasks, payment requests, forms, resources and agreements.

### Settings are not optional in practice

```json
"settings": { "exit_on_reply": true, "exit_on_closed": true, "max_sends_per_week": 2 }
```

- **`exit_on_reply`** — stop when the human replies. Without it a prospect who answers keeps
  receiving the sequence, which is the single most damaging thing an automation does to a coach's
  reputation.
- **`exit_on_closed`** — stop when the lead closes. Without it a new client keeps getting sales
  emails.
- **`max_sends_per_week`** — the brake. Two or three is plenty.

**Set all three unless the coach has a specific reason not to**, and say why you did.

### Writing the steps

- **Start with a `wait`.** A sequence that fires the instant a lead is created arrives before the
  coach's own reply and reads as automated.
- **Space it realistically** — days, not hours.
- **`condition` steps take `check`, and `ifFalse` is `stop` or `skip`.** Use `stop` when continuing
  would be wrong (they already booked); `skip` when it is just not applicable.
- **`email_draft` carries `subject` and `body` you write. `ai_email_draft` carries a `goal`** and is
  written at send time. Prefer `email_draft` when the coach cares about the wording — which is most
  of the time — and `ai_email_draft` where the message genuinely depends on context you cannot see
  when building.
- Every email step stops in Coach Review regardless of which kind.
- **`skipIfIntake`** avoids asking for something the lead already submitted.

**Do not invent the coach's voice at length.** Draft the structure, put real copy in the first
message, and tell them the wording is a starting point. A four-email sequence written entirely in a
model's voice is four emails the coach has to rewrite.

## Building an AI agent

```
crm_build_agent   name*, goal*, actions, channels, instructions
```

`goal` is exactly one of **`qualify`** · **`book`** · **`reactivate`** · **`faq`**.

> **Grant the FEWEST actions that do the job.** An agent with **no** actions can still draft replies
> for the coach — that is a complete, useful agent, and it is the right default for a coach who has
> not run one before.

Each action is a thing the agent can do without asking. Add one only when the coach names the
outcome it produces, and say what you granted and why. "It can book" is a decision; "it can book,
move stages, and apply labels" is three decisions presented as one.

`instructions` is where the coach's qualifying criteria, tone and hard boundaries go — what it must
never promise, what price it must not quote, when to hand to a human.

It is created **off and in Draft** whatever you pass. Switching it to Auto is the coach's decision,
made in the app where they can see what it would have said.

## Enrolling leads

```
crm_enroll_workflow        lead_id | lead_name, workflow_key*     (destructive)
crm_bulk_enroll_workflow   lead_ids*, workflow_key*, who          (destructive)
```

Get `workflow_key` from `crm_list_workflows`. Get ids from `crm_search_leads` — do not hand-assemble
a list of names.

**Bulk enrollment is confirmed once for the whole batch.** So the coach approves a single prompt
that may put two hundred people into a sequence.

**Say the number and who they are before you call it.** "This enrolls 214 leads — every lead with no
activity in 60 days" is the sentence that lets a coach catch a mistake. `who` should describe the
batch honestly for the record.

Email steps still stop in Coach Review, so a bulk enrollment does not immediately send 214 emails —
but it does queue them, and it does start clocks. Both are marked destructive because enrolling
somebody already in a sequence **moves where they are in it**.

## A worked example

> **Coach:** I've got loads of leads who just went quiet. Can you set up something to win them back?

**1. Check what exists and what the vocabulary allows:**

```
crm_list_workflows          is there already a win-back?
crm_list_stages             what are the open stages called?
crm_list_labels             is there a label to mark these?
```

**2. Propose the shape before building it.** A workflow is easier to discuss than to edit:

> Trigger on 45 days of no activity, three emails over three weeks, exits the moment they reply or
> close, capped at one send a week. Sound right?

**3. Build it:**

```json
crm_build_workflow {
  "name": "Win-back — 45 days quiet",
  "description": "Re-engages open leads with no activity for 45 days.",
  "trigger": "no_activity",
  "trigger_config": { "days": 45, "stages": ["<open stage keys>"] },
  "settings": { "exit_on_reply": true, "exit_on_closed": true, "max_sends_per_week": 1 },
  "steps": [
    { "kind": "email_draft", "subject": "Still thinking it over?",
      "body": "<short, low-pressure first message in the coach's voice>" },
    { "kind": "wait", "days": 7 },
    { "kind": "condition", "check": "replied", "ifFalse": "skip", "skipCount": 1 },
    { "kind": "stop" },
    { "kind": "email_draft", "subject": "One thing that might help",
      "body": "<value-first second message>" },
    { "kind": "wait", "days": 14 },
    { "kind": "email_draft", "subject": "Closing your file",
      "body": "<final, graceful exit message>" },
    { "kind": "add_label", "label": "Win-back completed" }
  ]
}
```

**4. Report it accurately:**

> Built and saved **paused** — nothing is running. Three emails over three weeks, exits on reply or
> close, one send a week maximum. Every email still stops in Coach Review before it goes out, so
> you'll approve each one the first time round.
>
> Read it in CRM → Automations and switch it on when you're happy. The first message is my wording
> — worth making it yours.

**5. Only if they ask, enroll the backlog** — and say the number first:

```
crm_search_leads   → the quiet ones
```

> That's 214 leads with no activity in 45+ days. Enrolling them all is one approval and starts the
> sequence for every one of them. Want me to, or start with a smaller batch?

## Related

- [crm-daily-pipeline](../crm-daily-pipeline/SKILL.md) — Coach Review, where drafted emails wait
- [crm-analytics](../crm-analytics/SKILL.md) — `crm_agent_activity` and the audit trail
- [crm-brain](../crm-brain/SKILL.md) — teaching the agents what to say
