# Template field reference

The exact fields, enums and limits for each builder. **A value outside an allowed set is dropped
rather than rejected**, so the template saves looking almost right — check this page instead of
guessing.

Common to every builder: `name` is required, `description` is optional, and `folder` files it by
name (case-insensitive, created if absent, **ignored when `client_id` is set**).

---

## `coach_create_form_template` — check-in forms

Required: `name`, `fields`. Accepts `client_id`.

Each entry in `fields` needs `label` and `type`:

| `type` | What the client sees | Extra fields |
| --- | --- | --- |
| `scale` | A rating from N to M | `scale_min` (default 1), `scale_max` (default 10) |
| `number` | Numeric entry | `unit` — e.g. `lbs`, `kg`, `mg/dL` |
| `text` | Free text | — |
| `checkbox` | A single yes/no | `options` if it has set choices |
| `multiselect` | Pick any of several | `options` — required, or there is nothing to pick |

`required` (boolean, default false) makes it mandatory.

**Those five are the whole enum.** There is no `date`, `photo`, `rating`, `dropdown`, `radio`, or
`slider`. A `dropdown` becomes `multiselect` with `options`; a 1–10 `rating` becomes `scale`.

---

## `coach_create_workout_template` — training programs

Required: `name`. **Does not accept `client_id`** — create, then
`coach_assign_workout_template_to_client`.

| Field | Notes |
| --- | --- |
| `exercises` | A single day's exercises. Use for a one-session template. |
| `days` | The **training cycle**. A "4-day split" is 4 entries. Use instead of `exercises`. |
| `comments` | Coach notes shown with the program. |
| `separate_template_per_day` | Saves each day as its own template. Still ONE call with every day. |
| `start_date` | `YYYY-MM-DD`. Assignment only — no effect on a library template. |
| `repeat_weeks` | How many times the cycle repeats. **Max 12**, default 1. Assignment only. |

Each exercise needs **either** `exercise_id` (from `coach_search_exercises`, preferred — it brings
the real demo video) **or** `name`.

Prefer the structured `rx` object over free-text `details`:

```json
{
  "exercise_id": "...",
  "block": "A1",
  "rx": { "warmup_sets": "2", "working_sets": "3", "reps": "8-10",
          "intensity": "RPE 8", "tempo": "3011", "rest": "90s" },
  "progression": { "metric": "weight", "amount": 5, "unit": "lb", "every_weeks": 1 },
  "notes": "Pause at the bottom",
  "alternative": { "name": "Goblet squat", "video_url": "..." }
}
```

`progression.metric` is `weight` or `reps`. `progression.unit` is `lb` or `kg`.

> **`repeat_weeks` is not the split length.** "Train 4 days a week" means 4 entries in `days` and
> `repeat_weeks` unset. Setting `repeat_weeks: 4` on a 4-day cycle gives 16 sessions.

---

## `coach_create_meal_plan_template` — nutrition

Required: `name`, `days`. **Does not accept `client_id`** — create, then
`coach_assign_meal_plan_template_to_client`.

**`days` has `maxItems: 1`.** A meal plan is one day.

| Field | Notes |
| --- | --- |
| `day_calorie_target` | Total calories for the WHOLE day. Portions are scaled to hit it exactly. |
| `instructions` | Timing, prep, hydration notes shown to the client. |
| `separate_template_per_meal` | One template per meal. Still ONE call carrying every meal. |

Each food takes `food_id` from `coach_search_foods` (guarantees real macros), plus:

- **`servings`** — always set it. It scales the database macros. The default of 1 is rarely a real
  portion.
- **`quantity`** — the human-readable amount the client reads: `"2 cups"`, `"6 oz"`, `"1 scoop"`.

`est_calories` / `est_protein_g` / `est_carbs_g` / `est_fat_g` exist for **one** case: a food that
came from a document the coach uploaded and that `coach_search_foods` cannot find. It is kept and
flagged unverified, and never added to the food database. **Never send these alongside a
`food_id`** — you would be overriding real macros with a guess.

> `separate_template_per_meal` still means **one** call to the builder, carrying the full day. Never
> call it once per meal, and never build one meal and say the rest will follow.

---

## `coach_create_habit_template` — habit stacks

Required: `name`, `tasks`. Accepts `client_id`.

Each task needs `label` and `frequency`; `description` is optional.

`frequency` is **free text**, not an enum — `"daily"`, `"3x per week"`, `"every morning"` all work.
Write what the client should read.

---

## `coach_create_supplement_template` — protocols

Required: `name`, `category`, `supplements`. Accepts `client_id`.

`category` enum — exactly these seven:

`gut_health` · `nervous_system` · `mitochondrial` · `hormonal` · `metabolic` · `performance` ·
`custom`

Each item takes `supplement_id` from `coach_search_supplements` (preferred — brings the real item
and its default dose, timing, frequency, route and brand) or a `name`.

`section` enum — `medication` · `hormone` · `peptide`. Set it to place an item in its own section
instead of the supplement timing grid; omit it for plain supplements and the database category
decides. For meds, hormones and peptides include the brand in the name, e.g.
`"Semaglutide (Ozempic)"`.

`dose`, `timing`, `frequency`, `route` and `notes` override the database defaults. `frequency` and
`route` apply to meds, hormones and peptides.

> Every field here is a coach recording **their own protocol**. Do not originate doses — see
> [review-bloodwork](../../review-bloodwork/SKILL.md) and the repo's `SAFETY.md`.

---

## `coach_create_instructions` — instruction documents

Required: `name`. Accepts `client_id`, `folder`.

Provide **at least one** of `content` (the document body) or `pinned_note` (a short note pinned for
the client). A call with neither has nothing to save.

---

## `coach_create_agreement_template` — agreements

Required: `name`. Takes `title` and `body`.

**No `folder` and no `client_id`** — agreements are not filed in the folder tree and are not
assigned through this builder.

---

## Editing: `coach_update_template`

`type` is one of `workout` · `meal_plan` · `habit` · `supplement` · `form` · `instructions` ·
`agreement`. Folders cover all of those except `agreement`.

| Argument | Effect |
| --- | --- |
| `add_fields` / `add_supplements` / `add_tasks` | **Appends.** Runs twice on a retry. |
| `remove_fields` / `remove_supplements` / `remove_tasks` | Strips only the named items. |
| `fields` / `supplements` / `tasks` / `days` / `exercises` | **Replaces everything.** |
| `replace_all: true` | Required for a replacement smaller than what is stored. |
| `folder: "none"` | Removes it from every folder. |

Intake and offboarding forms are refused by name.
