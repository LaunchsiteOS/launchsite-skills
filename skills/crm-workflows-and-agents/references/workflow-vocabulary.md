# Workflow and agent vocabulary

The exact enums `crm_build_workflow` and `crm_build_agent` accept. **A value outside these sets is
dropped rather than rejected**, so the workflow saves looking almost right and the step that matters
silently does nothing.

---

## Triggers — what enrolls a lead

Exactly one, in `trigger`:

| Trigger | Fires when | `trigger_config` |
| --- | --- | --- |
| `lead_created` | A new lead arrives | — |
| `intake_submitted` | They complete the intake form | — |
| `stage_change` | They move stage | `stage` |
| `payment_confirmed` | A payment clears | — |
| `appointment_booked` | They book | — |
| `label_applied` | A label is added | `label` |
| `label_removed` | A label is removed | `label` |
| `lead_lost` | They are moved to a lost stage | — |
| `link_clicked` | They click a tracked link | — |
| `lead_replied` | They reply | — |
| `coach_assigned` | A coach is assigned to them | — |
| `no_activity` | Nothing has happened for N days | `days`, `stages` |
| `date_field` | Relative to a date on their record | `field`, `offsetDays`, `direction` |
| `manual` | Only when enrolled by hand or in bulk | — |

`trigger_config` fields:

| Field | Type | For |
| --- | --- | --- |
| `stage` | string | `stage_change` |
| `stages` | array | `no_activity` — which open stages to watch |
| `days` | number | `no_activity` |
| `label` | string | `label_applied` / `label_removed` |
| `field` | string | `date_field` — which date on the record |
| `offsetDays` | number | `date_field` |
| `direction` | `before` \| `after` | `date_field` |

**`manual` is the right trigger for a sequence only ever started deliberately** — a bulk win-back
you control, rather than something that fires on its own.

---

## Settings

| Setting | Type | Why it matters |
| --- | --- | --- |
| `exit_on_reply` | boolean | Stop when the human replies. **Set this.** Without it, a prospect who answers keeps receiving the sequence. |
| `exit_on_closed` | boolean | Stop when the lead closes. Without it, a new client keeps getting sales emails. |
| `max_sends_per_week` | number | The brake. 1–3 is plenty. |

---

## Step kinds

In `steps`, in order. Exactly one `kind` each.

### Messaging

| `kind` | Fields | Notes |
| --- | --- | --- |
| `email_draft` | `subject`, `body`, `skipIfIntake` | You write the copy. **Stops in Coach Review.** |
| `ai_email_draft` | `goal`, `skipIfIntake` | Written at send time from `goal`. **Stops in Coach Review.** |

Prefer `email_draft` when the coach cares about the wording — which is most of the time. Use
`ai_email_draft` where the message genuinely depends on context unavailable at build time.

`skipIfIntake` avoids asking for something the lead has already submitted.

### Timing and control flow

| `kind` | Fields | Notes |
| --- | --- | --- |
| `wait` | `days` | Days, not hours. |
| `condition` | `check`, `ifFalse`, `skipCount` | `ifFalse` is `stop` or `skip`; `skipCount` says how many steps to skip. |
| `stop` | — | Ends the sequence for that lead. |

`stop` when continuing would be wrong (they already booked). `skip` when a step is merely not
applicable.

### Record changes

| `kind` | Fields |
| --- | --- |
| `move_stage` | `stage` |
| `add_label` | `label` |
| `remove_label` | `label` |
| `note` | `note` |
| `create_task` | `note`, `inDays` |

Stages and labels are matched **by name**, per coach. Call `crm_list_stages` and `crm_list_labels`
first — a step naming a label that does not exist does nothing, silently.

### Sending things out

| `kind` | Fields | Notes |
| --- | --- | --- |
| `send_form` | `form` | By name. |
| `send_resource` | `resource` | By name. |
| `send_agreement` | `template` | Contract template, by name. |
| `request_payment` | `value` | **Asks a real person for money.** Never add it unprompted. |
| `start_onboarding` | — | Begins the client onboarding flow. |

> `request_payment` and `send_agreement` are the two steps a coach must have explicitly asked for.
> Adding either because the sequence "logically needs it" puts a payment request or a contract in
> front of a prospect the coach did not intend to bill.

---

## Agents

`crm_build_agent` — an agent holds a conversation with a **prospect**.

`goal` is exactly one of:

| Goal | The agent is trying to |
| --- | --- |
| `qualify` | Find out whether this lead is a fit |
| `book` | Get a consult on the calendar |
| `reactivate` | Restart a conversation that went quiet |
| `faq` | Answer questions about the offer |

`actions` — what it may do without asking. **Grant the fewest that do the job.** An agent with
**no** actions still drafts replies for the coach, which is a complete and useful agent and the
right default for a coach's first one.

`channels` — where it speaks.

`instructions` — qualifying criteria, tone, and the hard boundaries: what it must never promise,
what price it must not quote, when to hand over to a human. Write the boundaries explicitly; an
agent with a goal and no limits will pursue the goal.

**Created off and in Draft whatever you pass.** Draft means everything waits for the coach. Moving
it to Auto is their decision, made in the app where they can read what it would have said.
