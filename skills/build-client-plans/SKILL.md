---
name: build-client-plans
description: "Build a meal plan or workout program directly for one named client in LaunchSite OS, hit an exact calorie and macro target without guessing portions, and edit a plan the client already has without wiping it. Covers the create-for-a-person versus save-a-template decision, the macro solver, and the replace-not-merge rule on edits. Triggers: 'build her a meal plan', 'write him a program', 'a 3000 calorie day for Dana', 'change her Wednesday workout', 'update his supplement stack', 'hit 200g protein', 'add a meal to her plan'."
---

# Building a plan for one client

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

## First decide: a person, or the library?

This is the fork everything else depends on, and it is **not** decided by whether the coach says the
word "template".

**It is decided by whether the request names a PERSON.**

| The coach said | Tool | Skill |
| --- | --- | --- |
| "Build Dana a 2,200 calorie day" | `coach_create_meal_plan` | this one |
| "Write Marcus a push/pull/legs split" | `coach_create_workout_program` | this one |
| "Build me a 3,000 calorie plan" | `coach_create_meal_plan_template` | [build-templates](../build-templates/SKILL.md) |
| "A generic high-protein day I can assign later" | `coach_create_meal_plan_template` | [build-templates](../build-templates/SKILL.md) |

"Build me a plan" names nobody — that is a library template, even though it sounds personal.
"For me" is the coach, not a client.

If it is genuinely ambiguous, ask. Building into the library when a client was meant means the
client has nothing; building onto a client when the library was meant puts a plan in front of a real
person who did not expect one.

Get the id with `coach_search_clients` first. **Never guess one.**

## Meal plans

```
coach_create_meal_plan   client_id*, name*, days*, day_calorie_target, instructions
```

**`days` has `maxItems: 1`.** A meal plan is one day the client repeats. "A 7-day plan" means either
one day, or seven separate plans — ask which.

Reference every food by `food_id` from `coach_search_foods`. That is what guarantees real macros.
Always set `servings` (it scales the database values — the default of 1 is rarely a real portion)
and always set `quantity`, the human-readable amount the client actually reads: `"6 oz"`,
`"1 scoop"`, `"2 cups"`.

### Hitting a target without guessing

**When the coach gives a calorie or macro target, do not solve it yourself.**

```
coach_estimate_meal_macros   target { calories, protein_g, carbs_g, fat_g }, days*
```

Pass the draft **and** the target. It computes exact macros from authoritative database values and
**returns corrected servings that hit the target**. Read-only — it saves nothing.

The loop is:

1. Draft the day with sensible foods and rough portions.
2. Call `coach_estimate_meal_macros` **once**, with `target`.
3. Copy the servings it returns into `coach_create_meal_plan`.
4. Done.

**Do not iterate.** Calling it repeatedly while nudging portions by hand is the failure this tool
exists to prevent: it burns units, it converges slower than the solver, and the numbers you land on
are approximations of numbers the tool would have given you exactly.

`day_calorie_target` on `coach_create_meal_plan` makes the app scale portions so the day sums
exactly. Pass it whenever the coach gave a day-level goal.

## Workout programs

```
coach_create_workout_program   client_id*, name*, exercises | days, comments, start_date, repeat_weeks
```

- **One session** → pass `exercises`.
- **A split** (PPL, upper/lower, an N-day week) → pass `days`, one entry per training day. `type`
  is `workout` or `rest`.

Either way this is **ONE program**, one entity. If the coach wants each day as its own separate
thing, that is a different shape — see [build-templates](../build-templates/SKILL.md).

Two fields that are only meaningful because this assigns to a person:

- **`start_date`** (`YYYY-MM-DD`) — day 1 lands here, following days on consecutive dates. Compute
  it from today when the coach says "starting Monday".
- **`repeat_weeks`** — how many times the cycle repeats. **Max 12**, default 1.

> **`repeat_weeks` is not the split length.** "Four days a week" is four entries in `days` with
> `repeat_weeks` unset. Setting `repeat_weeks: 4` on a four-day cycle gives sixteen sessions.

Reference exercises by `exercise_id` from `coach_search_exercises` — that brings the real demo video
the client watches. Prefer the structured `rx` object (`warmup_sets`, `working_sets`, `reps`,
`intensity`, `tempo`, `rest`) over free-text `details`, and set `progression` so the program advances
itself.

## Editing a plan the client already has

```
coach_list_client_plans              client_id  → plan_id, plan_type, enabled
coach_update_client_assigned_plan    (destructive)
```

**`plan_type` is one of `nutrition` · `training` · `supplement` · `habit`.**

Here is the rule that costs coaches real work when it is missed:

> **The array fields REPLACE what is stored. They do not merge.**

`tasks`, `sections`, `grid_rows` and `content` all overwrite. To add one supplement to a twelve-item
stack you must **read the plan first and send back all thirteen** — sending one item leaves the
client with a one-item stack.

So the sequence is never "just update it". It is:

1. **Read** — `coach_get_supplement_schedule`, `coach_get_current_meal_plan`,
   `coach_get_current_workout`, or `coach_list_client_goals`, matching the plan type.
2. **Merge in your head** — the full list, with the change applied.
3. **Write** the whole thing back.

A replacement that ends up **smaller** than what is stored is refused unless you pass
`replace_all: true`. That guard exists precisely because the one-item-stack failure happened. If you
hit it, **stop and re-read** — do not reach for `replace_all` to make the error go away. Pass it only
when the coach genuinely wants to start from scratch.

## Showing and hiding a plan

```
coach_set_client_plan_enabled   client_id, plan_type, plan_id, enabled
```

Enabling adds it to the client's current plan and makes it visible. Disabling removes it from view
but **keeps it on the coach's side** — this is **not deletion**, and it is reversible any time. Say
that when a coach worries about "removing" something.

Do not enable a section that has nothing in it. An empty Nutrition tab reads as a broken app.

## A worked example

> **Coach:** Give Dana a 2,200 calorie day, 180g protein, four meals. She hates eggs.

**1. Find her, and check what you already know.**

```
coach_search_clients "Dana"          → client_id
coach_search_knowledge_base { query: "food preferences", client_id }
```

The knowledge search is one unit and it is where "hates eggs" would already be recorded, along with
anything else the coach has told the system. **Pass `client_id`** or her own memories are excluded.

**2. Find real foods.**

```
coach_search_foods "greek yogurt" / "chicken breast" / "jasmine rice" / "olive oil" ...
```

**3. Draft four meals with rough portions, then solve once:**

```json
coach_estimate_meal_macros {
  "target": { "calories": 2200, "protein_g": 180 },
  "days": [ { "label": "Day 1", "meals": [ ...four meals with food_id + rough servings... ] } ]
}
```

It returns corrected servings.

**4. Build it with those servings — no further guessing:**

```json
coach_create_meal_plan {
  "client_id": "<Dana>",
  "name": "Dana — 2,200 / 180p",
  "day_calorie_target": 2200,
  "instructions": "Meal 3 within 90 minutes of training. Water 3L.",
  "days": [ { "label": "Day 1", "meals": [ ...solved servings... ] } ]
}
```

**5. Tell the coach what landed**, including the actual macros — and that Dana can see it now.

If the coach then says *"actually make it five meals"*, that is an **edit**:
`coach_list_client_plans` → read the current plan → send the full five-meal day back. Not a second
`coach_create_meal_plan`, which would leave her with two.

## Related

- [build-templates](../build-templates/SKILL.md) — the library version of all of this
- [teach-your-methodology](../teach-your-methodology/SKILL.md) — so standing rules apply without
  being restated every time
- [client-progress-review](../client-progress-review/SKILL.md) — whether the plan is working
