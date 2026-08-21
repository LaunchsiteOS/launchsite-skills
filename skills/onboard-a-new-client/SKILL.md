---
name: onboard-a-new-client
description: "Set up a single new client in LaunchSite OS end to end — create their account, fill their profile, set their phase and goals, assign their training, nutrition, habit, supplement and check-in templates, and add them to a group. Triggers: 'add a new client', 'set up a client', 'onboard this person', 'they signed up today', 'get them started', 'new client setup', 'assign her a program'."
---

# Setting up a new client

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

For **one** person. Several at once is [migrate-clients](../migrate-clients/SKILL.md), which
previews before it creates.

## Check they are not already there

```
coach_search_clients     (by name and by email)
```

Coaches re-onboard people who paused, and a second account splits somebody's history in two. If
they exist but are inactive, the coach reactivates them in the app — that is not reachable here.

## Step 1 — Create the account

```
coach_create_client
```

**This provisions a real login and emails them a welcome with their intake link, immediately.**
Confirm the **email address, character for character**, before calling it. A typo sends a stranger
an invitation into the coach's practice and leaves the actual client waiting.

Name and email are what matter. Everything else can follow.

## Step 2 — Profile and phase

```
coach_update_client_profile     details from the sign-up
coach_get_grading_config        the coach's own phases
coach_update_client_phase       where this person starts
```

**Phases are per coach.** Read `coach_get_grading_config` rather than assuming names like "Prep" or
"Off-season" exist. If the client's starting point is not obvious, leave them in the entry phase —
that is what it is for.

**These three overwrite rather than add.** `coach_update_client_profile`,
`coach_update_client_phase` and `coach_set_client_plan_enabled` each replace what is already on the
record. On a brand-new client that is nothing, so it does not matter — but the same three tools are
what you would reach for on an existing client, where sending a field you were not asked to change
silently discards what the coach put there. **Send only the fields you were actually given.**

## Step 3 — Goals

```
coach_create_client_goal
```

One or two, specific and dated. A goal the client cannot tell they have hit is not a goal.

## Step 4 — Assign their plans

If the coach's library is empty, build first — [build-templates](../build-templates/SKILL.md).
Otherwise `coach_list_templates` and pick.

```
coach_assign_workout_template_to_client
coach_assign_meal_plan_template_to_client
coach_assign_form_template_to_client
coach_assign_habit_template_to_client
coach_assign_supplement_template_to_client
coach_assign_instruction_template_to_client
```

Two things to get right here:

- **The check-in form must be a real check-in form.** Intake and offboarding forms are refused by
  name, and that refusal is protecting the client — assigning the intake form makes their weekly
  check-in the 15-question onboarding questionnaire, every week. If the coach has no check-in form
  yet, say so and offer to build one.
- **`coach_assign_workout_template_to_client` takes the start date.** "Starting Monday" is set here,
  on the assignment — not on the library template, which has no calendar.

`coach_set_client_plan_enabled` controls which sections the client sees. Do not switch on a section
that has nothing in it; an empty Nutrition tab on day one reads as a broken app.

## Step 5 — Fit them into the practice

```
coach_list_client_groups / coach_set_client_group_members    cohort or programme
coach_create_calendar_events                                 first call, first check-in
coach_add_coach_note                                         why they came, what to watch
```

If they came through the CRM, close the loop: `crm_search_leads` to find them, then
`crm_move_lead_stage` to mark them won. A lead who became a client but stayed open in the pipeline
quietly corrupts every conversion number the coach looks at.

Lab work belongs in [review-bloodwork](../review-bloodwork/SKILL.md) — and its intake context block
is worth filling now, while the coach has the sign-up in front of them.

## Report back

Tell the coach exactly what was created and assigned, and **what the client will see when they first
log in**. That is the thing they actually want to know, and it is the check that catches a plan
assigned to the wrong person while it is still cheap to fix.
