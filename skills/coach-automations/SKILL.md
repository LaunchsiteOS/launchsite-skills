---
name: coach-automations
description: "Build client-facing automations in LaunchSite OS — a flow of trigger, action, condition, delay and AI-agent nodes that reacts to check-ins, compliance drops, phase changes, inactivity or a schedule. Covers the node graph, the recurring-brief pattern, passing one node's output into the next, and the actions that reach real clients. Triggers: 'automate my check-in replies', 'message her if compliance drops', 'weekly summary every Monday', 'birthday message', 'automation', 'when a new client signs up', 'nudge inactive clients'."
---

# Client automations

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

**These reach real clients.** An automation sends messages, emails and WhatsApp on the coach's
behalf, on its own schedule, to people who trust them. Unlike a CRM workflow — where every email
stops in Coach Review — a `coach_*` automation acts when it fires.

So the rule for this skill is simple and firm: **describe exactly who it will contact and when,
before you create it.**

## Look first

```
coach_list_automations         what exists, and whether it is on
coach_get_automation           one in full
coach_list_webhook_endpoints   required before any send_webhook node
```

Coaches accumulate overlapping automations. Two that both message on a low check-in score means the
client gets two messages, and neither automation looks wrong on its own.

## The shape

```
coach_create_automation   name*, nodes*, description, is_active
```

`nodes` is a **flow**: each node has an `id` (any unique string — `"n1"`), a `type`, a `config`, and
an edge to the next node.

- **Exactly one `trigger`, and it is first.**
- **`next`** points at the following node id. **Omit it to end the flow.**
- **`condition` nodes use `true_next` and `false_next` instead** of `next`.

Five node types: `trigger` · `action` · `condition` · `delay` · `ai_agent`.

> **There is no `send_message` node type.** A message is `type: "action"` with
> `config.action_type: "send_message"`. This is the single most common way to build an automation
> that does nothing.

The full vocabulary — 14 trigger types, 10 action types, condition fields and operators, delay
units, and the `ai_agent` config — is in
[`references/automation-nodes.md`](references/automation-nodes.md). **Read it rather than guessing.**

## Config values are flat

> **Every config value must be a string, number, boolean, or a list of those. Never an object.**

To use an earlier node's result, put a **reference in the text**:

```
{{ $node["n3"].text }}          the whole reply from node n3
{{ client_name }}               and other template variables
```

When one `ai_agent` must produce **several** things — a client message *and* a private coach note —
do not ask for JSON in the prompt. Set `"response_format": "json"` and `"json_keys"` to a
comma-separated list of field names, then reference **one field** downstream:

```
{{ $node["n2"].json.client_message }}
{{ $node["n2"].json.coach_note }}
```

**Never send a whole `ai_agent` reply to a client** when it was asked for structured output — the
client receives the JSON.

## Actions that reach people

| `action_type` | Reaches | Note |
| --- | --- | --- |
| `send_message` | The client, in-app | The common one |
| `send_email` | The client's inbox | |
| `send_whatsapp` | The client's phone | Most intrusive — flag it |
| `bulk_message` | **Many clients at once** | See below |
| `notify_coach` | The coach only | Safe |
| `add_coach_note` | Nobody | Safe |
| `flag_client` | The coach's view | Safe |
| `advance_phase` | Changes the client's phase | |
| `send_agreement` | Sends a contract to e-sign | Needs `contract_template_id` |
| `send_webhook` | An external system | Needs a real endpoint id |

> **`bulk_message` deserves a pause.** Bulk messaging the roster is *not* reachable as a direct
> tool — it is permanently excluded from this connection. Inside an automation it is available, and
> it is the one action that can reach every client from a single mistake. Only build it when the
> coach has explicitly asked for a broadcast, and say how many people it would reach.

`send_webhook` needs a `webhook_endpoint_id` from `coach_list_webhook_endpoints`. **Call that first
and use an id it returned. Never invent one** — and if the coach has none, say so and point them at
**Settings → Private Integrations** rather than guessing.

`send_agreement` pairs naturally with the `new_client` trigger.

## Recurring briefs

For **"every Monday, summarise…"**, the pattern is:

- `trigger_type: "schedule"` with `recurrence_interval`, `recurrence_unit`, `schedule_time` (`HH:MM`)
  and, for weekly, `schedule_weekdays` (`0` = Sunday … `6` = Saturday).
- An **`ai_agent`** node to do the analysis — not an `action`. Analytical briefs and progress
  summaries are what `ai_agent` is for.
- **Start it active** when the coach explicitly asked for a recurring routine. That is the one case
  where creating it switched on is the right default; anything reactive should start off so they can
  read it first.

Give the agent `memory_mode: "client"` when it needs the client's history, and **the fewest
`allowed_tools` that do the job**. An agent with `read_client` and `notify_coach` writes the coach a
brief and touches nothing else — the right shape for a first automation. Adding `send_message` means
it can talk to clients unattended.

## Editing

```
coach_update_automation_nodes   automation_id*, nodes*, name, description   (destructive)
coach_toggle_automation         automation_id*, is_active*                  (destructive)
```

> **`nodes` REPLACES the entire graph.** There is no patch form.

So: `coach_get_automation` first, rebuild the complete array with your change applied, and send it
all back. Sending only the node you changed leaves a one-node automation.

Toggling off is the safe way to stop something misbehaving — it is reversible, and it is the right
first move when a coach says an automation is sending the wrong thing. **Deleting automations is not
available over this connection**; say so and point them at the app.

## A worked example

> **Coach:** If someone's compliance drops below 60%, I want to know — and I want them nudged. But
> not on a weekend.

**1. Confirm the shape in words before building it**, because this one contacts clients:

> Fires when compliance drops under 60%. Notifies you straight away, waits a day, then messages the
> client. I'll have the message written by an AI step so it reflects their actual data rather than
> being a form letter. It'll go to any client who crosses that threshold — happy with that?

**2. Build it:**

```json
coach_create_automation {
  "name": "Compliance drop — notify and nudge",
  "description": "Alerts the coach when a client's compliance falls under 60%, then nudges the client the next day.",
  "is_active": false,
  "nodes": [
    { "id": "n1", "type": "trigger",
      "config": { "trigger_type": "compliance_drop" }, "next": "n2" },

    { "id": "n2", "type": "condition",
      "config": { "field": "compliance_pct", "operator": "lt", "value": 60 },
      "true_next": "n3", "false_next": null },

    { "id": "n3", "type": "action",
      "config": { "action_type": "notify_coach",
                  "notification_title": "Compliance drop",
                  "notification_body": "{{ client_name }} has fallen below 60% compliance." },
      "next": "n4" },

    { "id": "n4", "type": "delay",
      "config": { "delay_value": 1, "delay_unit": "days" }, "next": "n5" },

    { "id": "n5", "type": "ai_agent",
      "config": { "provider": "copilot", "memory_mode": "client",
                  "allowed_tools": ["read_client"],
                  "system_prompt": "You write short, warm, non-judgemental nudges in the coach's voice. Never diagnose. Never mention compliance percentages.",
                  "input_prompt": "Write two or three sentences to {{ client_name }} checking in on how the last week went and offering to adjust anything that is not fitting.",
                  "agent_max_iterations": 4, "max_tokens": 400 },
      "next": "n6" },

    { "id": "n6", "type": "action",
      "config": { "action_type": "send_message", "message": "{{ $node[\"n5\"].text }}" } }
  ]
}
```

Note: `n5` has only `read_client` — it drafts, and `n6` is what sends. That separation is what keeps
the agent from messaging on its own.

**3. Report it honestly, including what you did not do:**

> Built and left **switched off** so you can read it first. When you enable it: any client crossing
> below 60% triggers a notification to you, then a day later an AI-written nudge goes to them
> in-app.
>
> Two things I didn't do — you mentioned weekends, and there's no weekday filter available on a
> reactive trigger like this one, only on scheduled automations. And it messages every client who
> crosses the threshold, not just the ones you'd pick. If either matters, the alternative is a
> scheduled Monday brief that just tells you who dropped, and you message them yourself.

That last paragraph is the part worth writing. Saying what an automation *cannot* do is more useful
than quietly building something close.

## Related

- [crm-workflows-and-agents](../crm-workflows-and-agents/SKILL.md) — the lead-facing equivalent
- [weekly-check-in-review](../weekly-check-in-review/SKILL.md) — the manual version of this work
- [teach-your-methodology](../teach-your-methodology/SKILL.md) — so an agent node sounds like them
