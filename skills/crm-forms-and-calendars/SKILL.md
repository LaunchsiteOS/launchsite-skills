---
name: crm-forms-and-calendars
description: "Build intake forms, applications, lead-magnet questionnaires, scorecards and quizzes in LaunchSite OS, and set up bookable calendars with public booking links. Covers the email mapping that turns a submission into a lead, the question-id rule that decides whether existing answers survive an edit, and what booking can and cannot be done over this connection. Triggers: 'build me an intake form', 'application form', 'lead magnet quiz', 'scorecard', 'set me up a booking link', 'discovery call calendar', 'edit my form', 'mark them as a no-show'."
---

# Forms and booking calendars

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

Two things to understand before either: **a form goes live the moment it is saved**, and **editing a
form can detach every answer already collected**. Both are covered below.

## Forms

```
crm_list_forms   what exists
crm_get_form     ONE form in full, WITH question ids
crm_create_form  title*, questions*, description, consent_text
crm_update_form  form_id*, questions, title, description, consent_text   (destructive)
```

This is what a coach means by an **intake form, an application, a lead-magnet questionnaire, a
scorecard, or a quiz** — they are all the same object.

### It is public immediately

> **A form goes LIVE on a public URL as soon as it is saved**, and **every submission creates or
> updates a lead** in the pipeline.

Say that when you propose one. There is no draft state to hide behind: the moment the coach approves
the call, the form is a page anyone with the link can fill in, and the answers land in their
pipeline as real leads.

### Exactly one question must map to `email`

`map_to` is what turns an answer into a field on the lead. **Exactly one question must map to
`email`** — that mapping is what makes a submission a lead rather than an orphaned response.

Allowed `map_to` values:

`name` · `email` · `phone` · `primaryGoal` · `symptoms` · `conditions` · `medications` ·
`obstacle` · `sleep` · `energy` · `digestion` · `stress` · `training` · `notes`

Question `type` is one of: `text` · `textarea` · `select` · `multi` · `email` · `phone`.
`select` and `multi` need `options`. `weight` scores an answer, for a quiz or scorecard.

Map everything you reasonably can. An answer with no `map_to` is readable on the submission but does
not populate the lead record, so it will not show up where the coach works.

### `consent_text` when you collect health information

Several `map_to` targets are health data — `symptoms`, `conditions`, `medications`. If the form asks
for any of them, **set `consent_text` and tell the coach it is there**, saying what the form
collects and what it will be used for. Do not write legal conclusions or invent a policy; describe
what the form does and let the coach word the rest. See [SAFETY.md](../../SAFETY.md).

### Editing: the id rule

This is the sharpest edge in this skill.

> **`questions` REPLACES the whole list.** And **a submitted answer is filed under its question's
> `id`** — so a question that comes back **without the id it already had** is treated as a new
> question, and **every answer already collected under the old id is detached** from the question
> that asked it.

So the sequence is not optional:

1. **`crm_get_form`** — every time, immediately before editing. It is the only tool that returns the
   ids.
2. Carry **every** id through **unchanged** for questions the coach is keeping.
3. Send back the full list — the ones being kept and the ones being added.

A new question simply arrives without an `id`. That is correct, and it is exactly why the ids on the
existing ones matter so much: the absence of an id is the signal for "this is new".

**Never edit a form from memory of what it contained**, even within the same conversation, and never
reconstruct the question list from `crm_list_forms` — it does not carry ids.

## Calendars

```
crm_list_calendars   what exists, and the ids
crm_create_calendar  name*, duration_minutes, buffer_minutes, advance_days, calendar_type
crm_update_calendar  calendar_id*, ...                                   (destructive)
```

A calendar is a **named appointment type with its own public booking link** — "Discovery call",
"60-minute consult", "Body composition scan". This is what "set me up a booking link" means.

`calendar_type` is one of `personal` · `round_robin` · `collective` · `class` · `service`.

Two properties worth stating when you create one:

- **It is switched ON and bookable straight away.** Like forms, there is no draft.
- **It never becomes the DEFAULT calendar.** The default is the one the coach's existing links point
  at, and changing that silently would break links they have already sent.

For `crm_update_calendar`, **use an id from `crm_list_calendars` in THIS turn** — not one remembered
from earlier in the conversation.

Two things it deliberately **cannot** do, and both are protections rather than gaps:

- **It cannot change the public link.** Every link the coach has already sent would stop working.
- **It cannot switch a calendar off.** Taking a calendar offline is a decision made where the coach
  can see what is already booked into it.

If a coach asks for either, say why and point them at CRM → Calendars.

`price_cents` is in **cents**. A £75 consult is `7500`.

## Booking itself is not available here

**Booking, rescheduling and cancelling an appointment cannot be done over this connection**, and
that is deliberate rather than an oversight. Those operations run notify-the-client and
mirror-to-Google side effects that a second writer would eventually skip — and the visible symptom
is a client who was never told their session moved.

So: read appointments with `crm_list_appointments`, and send the coach to their calendar for the
booking itself. Do not improvise a workaround.

What you *can* do:

```
crm_mark_no_show   appointment_id*, no_show    (destructive)
```

Get the `appointment_id` from `crm_list_appointments` **this turn — never from memory**.

The appointment does not move and **nobody is emailed**. The mark is what the coach sees on the
diary and what the booking-page analytics counts. Use `no_show: false` only to undo a mark made by
mistake.

## A worked example

> **Coach:** I need an application form for my 1:1 programme, and a discovery call link to send
> people who pass.

**1. Check what exists** — coaches accumulate near-duplicate forms:

```
crm_list_forms
crm_list_calendars
```

**2. Say what creating them does, before doing it:**

> Both go live immediately — the form on a public URL, the calendar as a bookable link — and every
> form submission creates a lead in your pipeline. Happy to go ahead?

**3. Build the form**, mapping everything sensible and exactly one email:

```json
crm_create_form {
  "title": "1:1 Coaching Application",
  "description": "A few questions so I can see whether this is a fit before we talk.",
  "consent_text": "Your answers are used to assess fit for coaching and are stored in my client management system.",
  "questions": [
    { "label": "Your name", "type": "text", "map_to": "name", "required": true },
    { "label": "Email", "type": "email", "map_to": "email", "required": true },
    { "label": "Mobile", "type": "phone", "map_to": "phone" },
    { "label": "What are you trying to achieve?", "type": "textarea", "map_to": "primaryGoal", "required": true },
    { "label": "What has stopped you so far?", "type": "textarea", "map_to": "obstacle" },
    { "label": "How would you rate your sleep?", "type": "select",
      "options": ["Good", "Patchy", "Poor"], "map_to": "sleep", "weight": 1 },
    { "label": "Anything I should know medically?", "type": "textarea", "map_to": "conditions" }
  ]
}
```

The `conditions` question is why `consent_text` is set — it collects health information.

**4. Build the calendar:**

```json
crm_create_calendar {
  "name": "Discovery call",
  "duration_minutes": 20,
  "buffer_minutes": 10,
  "advance_days": 21,
  "calendar_type": "personal",
  "description": "A short call to see whether working together makes sense."
}
```

**5. Report what is live now, and what happens next:**

> Both are live. The application form is on its public URL and every submission will land as a lead
> in your pipeline. The discovery call is bookable — 20 minutes, 10-minute buffer, up to 3 weeks
> ahead. It hasn't changed your default calendar, so existing links still point where they did.

**6. Then connect them.** A workflow triggered on `intake_submitted` can label the lead and send the
booking link automatically — [crm-workflows-and-agents](../crm-workflows-and-agents/SKILL.md).

## Related

- [crm-daily-pipeline](../crm-daily-pipeline/SKILL.md) — working the leads these produce
- [crm-workflows-and-agents](../crm-workflows-and-agents/SKILL.md) — what happens after a submission
- [build-templates](../build-templates/SKILL.md) — client-facing check-in forms, a different thing
