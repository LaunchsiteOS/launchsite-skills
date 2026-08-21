# Automation node reference

The exact vocabulary `coach_create_automation` and `coach_update_automation_nodes` accept.

Every node: `id*` (any unique string), `type*`, `config*`, plus `next` — or `true_next` /
`false_next` on a condition. **Omit `next` to end the flow.**

> **Every config value must be a string, number, boolean, or a list of those. Never an object.**

---

## `trigger` — exactly one, and it is first

`config.trigger_type`, one of:

| Trigger | Fires when |
| --- | --- |
| `new_client` | A client is created |
| `check_in_submitted` | They submit a check-in |
| `low_check_in_score` | A check-in scores low |
| `system_grade_drop` | Their system grade falls |
| `phase_advanced` | They move up a phase |
| `phase_eligible` | They become eligible to advance |
| `message_received` | They send a message |
| `compliance_drop` | Compliance falls |
| `compliance_milestone` | Compliance hits a milestone |
| `check_in_inactivity` | No check-in for a while |
| `daily_log_inactivity` | No daily log for a while |
| `schedule` | On a recurring clock |
| `birthday` | Their birthday |
| `holiday` | A holiday |

### `schedule` needs four more fields

| Field | Value |
| --- | --- |
| `recurrence_interval` | number |
| `recurrence_unit` | `minutes` \| `hours` \| `days` \| `weeks` \| `months` |
| `schedule_time` | `HH:MM` |
| `schedule_weekdays` | `0` = Sunday … `6` = Saturday (weekly routines) |

When the coach explicitly asked for a recurring routine, **start it active**.

---

## `action` — `config.action_type` plus its own fields

| `action_type` | Fields | Reaches |
| --- | --- | --- |
| `send_message` | `message` | The client, in-app |
| `send_email` | `email_subject`, `email_body` | The client's inbox |
| `send_whatsapp` | — | The client's phone |
| `bulk_message` | — | **Many clients at once** |
| `notify_coach` | `notification_title`, `notification_body` | The coach only |
| `add_coach_note` | `note_template` | Nobody |
| `flag_client` | `flag_reason` | The coach's view |
| `advance_phase` | — | Changes the client's phase |
| `send_agreement` | `contract_template_id` | Sends a contract to e-sign |
| `send_webhook` | `webhook_endpoint_id` | An external system |

> **There is no `send_message` node TYPE.** A message is `type: "action"` with
> `action_type: "send_message"`.

**`bulk_message`** reaches many clients from one mistake, and direct bulk messaging is otherwise
excluded from this connection entirely. Build it only when the coach has asked for a broadcast, and
say how many people it reaches.

**`send_webhook`** needs an id from `coach_list_webhook_endpoints`. Call it first; never invent an
id. If the coach has no endpoints, point them at **Settings → Private Integrations**.

**`send_agreement`** pairs naturally with the `new_client` trigger.

---

## `condition` — branches on a number

```json
{ "field": "compliance_pct", "operator": "lt", "value": 60 }
```

| `field` | |
| --- | --- |
| `energy_level` · `sleep_quality` · `stress_level` | check-in values |
| `digestion_quality` · `training_recovery` | check-in values |
| `compliance_pct` | supplement compliance |

`operator`: `lt` · `lte` · `eq` · `gte` · `gt`. `value` is a number.

Uses **`true_next` and `false_next`**, not `next`.

---

## `delay`

```json
{ "delay_value": 1, "delay_unit": "days" }
```

`delay_unit`: `minutes` · `hours` · `days` · `weeks`.

---

## `ai_agent` — a grounded multi-step client review

For analytical briefs and progress summaries. Not for sending a fixed message — that is an `action`.

| Field | Value |
| --- | --- |
| `provider` | `"copilot"` |
| `memory_mode` | `client` \| `automation` \| `none` |
| `allowed_tools` | any of `read_client` · `send_message` · `add_note` · `update_client_field` · `advance_phase` · `notify_coach` |
| `system_prompt` | Who it is and what it must never do |
| `input_prompt` | The task for this run |
| `force_tool` | optional, e.g. `"notify_coach"` |
| `agent_max_iterations` | e.g. `4` |
| `max_tokens` | e.g. `1024` |
| `response_format` | optional `"text"` \| `"json"` |
| `json_keys` | comma-separated field names, with `response_format: "json"` |

**Grant the fewest `allowed_tools` that do the job.** An agent with `read_client` drafts and touches
nothing; give the sending to a following `action` node. Adding `send_message` lets it message
clients unattended.

Put the hard boundaries in `system_prompt` — never diagnose, never quote a price, never promise a
result.

---

## Referencing an earlier node

Config values are flat, so a result is passed as a **reference inside text**:

```
{{ $node["n5"].text }}                  the whole reply from n5
{{ $node["n2"].json.client_message }}   one field, when n2 returned JSON
{{ client_name }}                       template variable
```

When one agent must produce several things at once, **set `response_format: "json"` and `json_keys`**
— do not ask for JSON in the prompt text, and **never send a whole JSON reply to a client**.
