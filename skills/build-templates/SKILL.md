---
name: build-templates
description: "Build and edit a coach's reusable template library in LaunchSite OS — workout programs, meal plans, check-in forms, habit stacks, supplement protocols, instructions and agreements — then file them in folders and assign them to clients. Covers the real field enums, the patch-versus-replace rules on editing, and why intake forms are refused. Triggers: 'make me a template', 'build a check-in form', 'create a workout program', 'new meal plan template', 'supplement stack', 'habit template', 'edit my template', 'organise my templates'."
---

# Building the template library

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

Seven library types, each with its own builder. Exact field names, enums and limits are in
[`references/template-schemas.md`](references/template-schemas.md) — **read it before building
rather than guessing an enum value**, because a value outside the allowed set is dropped rather
than rejected, so the template saves looking almost right.

## Look before you build

```
coach_list_templates
```

Two reasons, both of which cost the coach something if skipped:

- **Folders are matched by name and created if absent.** "Contest Prep" and "contest prep" are the
  same folder (matching is case-insensitive), but "Contest-Prep" is a third one. Reuse the name the
  coach already has.
- Coaches accumulate near-duplicates. If something close already exists, offer to **edit it**
  rather than adding a ninth "Weekly Check-In".

## The library copy versus the client copy

This is the distinction everything else follows from.

- Creating a template with **no `client_id`** puts it in the library, assigned to nobody.
- Assigning it gives that client **their own copy**.
- **Editing the library template does not change any client already assigned it.** They keep the
  version they were given. `coach_update_template` reports how many clients that is — pass that
  number on, because a coach who edits a template expecting their whole roster to update will
  otherwise find out much later.

To change what a client is actually doing, use `coach_update_client_assigned_plan`.

## Creating

Four builders take `client_id` and will create-and-assign in one step: forms, habits, supplements,
instructions.

**Workout and meal-plan templates do not.** Their published schema has no `client_id`, so a strict
client strips it and the assignment never happens. For those two, always:

1. Create the library template.
2. Assign with `coach_assign_workout_template_to_client` or
   `coach_assign_meal_plan_template_to_client`.

Two limits that surprise people:

- **A meal-plan template is exactly ONE day.** `days` has `maxItems: 1`. "A 7-day plan" means one
  day of meals the client repeats, or seven separate templates — ask which.
- **A workout `days` array is the CYCLE**, not a week of the calendar. "A 4-day split" is four
  entries in `days`. `repeat_weeks` is something else entirely (how many times the cycle repeats
  once assigned, max 12) and should be left unset unless the coach asks for it.

Use `coach_search_foods`, `coach_search_exercises` and `coach_search_supplements` and reference
items by their id. An id pulls real macros, real demo videos, and the database's default dose —
a name typed in free-text does not.

## Editing

`coach_update_template` edits in place. It is **destructive** and **not idempotent**, which changes
how you must call it:

- **`add_fields` / `add_supplements` / `add_tasks` append.** Calling one twice adds the item twice.
  If a call times out, **read the template back before retrying** rather than resending.
- **`remove_fields` / `remove_supplements` / `remove_tasks` name only what to strip.** Changing one
  question does not mean resending the whole form.
- **The plain arrays (`fields`, `supplements`, `tasks`, `days`, `exercises`) REPLACE everything.**
  A replacement smaller than what is stored is refused unless you pass `replace_all: true` — that
  guard exists because "add this one supplement" arriving as a one-item array turned a twelve-item
  stack into one row.

Prefer the patch form. Reach for full replacement only when the coach genuinely wants to start over.

`folder: "none"` takes a template out of every folder. `coach_create_template_folder` and
`coach_update_template_folder` manage the folders themselves; renaming a folder leaves its contents
in place.

## Intake and offboarding forms are refused

`checkin_form_templates` holds three different things told apart by `kind`: ordinary **check-in
forms**, the coach's **intake** questionnaire, and their **offboarding** form.

Assign and update **refuse the intake and offboarding forms by name**, and the listing filters them
out. This is deliberate. Assigning the intake form as a check-in form makes a client's recurring
weekly check-in the 15-question onboarding questionnaire — date of birth, gender, lab uploads —
every week.

So: if a coach's only form-type row is their intake form, **"assign my check-in form" has no answer
yet.** Say that and offer to build them one, rather than assigning what is there. Intake and
offboarding forms are edited on the coach's own Templates page.

## Assigning

Six assignment tools, one per type:

```
coach_assign_workout_template_to_client
coach_assign_meal_plan_template_to_client
coach_assign_form_template_to_client
coach_assign_habit_template_to_client
coach_assign_supplement_template_to_client
coach_assign_instruction_template_to_client
```

For a whole cohort, `coach_assign_templates_to_client_group` does it in one call against a group
from `coach_list_client_groups`.

**Assigning changes what a real person opens in their app tomorrow.** Say who is affected and how
many before you do it.
