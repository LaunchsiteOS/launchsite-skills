# Lab Intake Context Block — the 18 fields

Everything `coach_update_lab_intake` accepts, alongside `client_id`.

**The list below is the whole contract.** A key that is not on it is dropped rather than stored —
deliberately, so nothing can park unvalidated text on a health record. A value outside an allowed
enum is **ignored**, which is non-destructive but also silent: the field keeps whatever it had
while the reply may read as though something changed. Use the real values.

The write **merges**. Sending one field keeps the other seventeen. **Only an explicit empty string
(`""`) clears a field** — omitting it leaves it alone.

---

## Enum fields — these six accept only the values listed

| Field | Allowed values |
| --- | --- |
| `hrt_status` | `yes` · `no` · `suspected` · `unknown` |
| `training_status` | `sedentary` · `recreational` · `competitive` · `elite` |
| `stress_load` | `low` · `moderate` · `high` · `extreme` |
| `sleep_quality` | `good` · `disrupted` · `poor` · `unknown` |
| `cycle_phase` | `follicular` · `ovulatory` · `luteal` · `menopausal` · `on_bc` · `none` · `unknown` |
| `prior_labs` | `yes` · `no` · `unknown` |

Notes that matter for the analysis:

- **`cycle_phase` is the one to get right.** Estradiol and LH have no single optimal range — the
  same value is optimal, low, or an order of magnitude high depending on the phase. `unknown` is an
  honest answer and produces a caveated reading. A guess produces a confident wrong one.
- `on_bc` (hormonal birth control) is not a cycle phase in the ordinary sense and changes how the
  whole panel reads. Do not map it to `none`.
- `none` means the client does not cycle — not that the phase was not recorded. That is `unknown`.
- `hrt_status: suspected` exists for a reason: use it rather than forcing `yes` or `no`.

## Text fields — free text, up to 4,000 characters each

| Field | What belongs in it |
| --- | --- |
| `chief_complaint` | The one thing the client most wants resolved, in their words. |
| `symptoms` | What they actually report — with duration and pattern where known. |
| `cycle_status` | Regularity, length, changes, contraception history. The narrative behind `cycle_phase`. |
| `adherence` | How closely they have followed the current protocol. Affects what a marker means. |
| `exposure_water_damage` | Known or suspected water damage in home, work, car, gym. |
| `exposure_improves_away` | Whether symptoms improve away from a building — the single most useful mold-screening question. |
| `dietary_mold` | Dietary mold/mycotoxin sources: coffee, grains, dried fruit, nuts, wine. |
| `lifestyle` | Work pattern, shift work, travel, alcohol, training environment. |
| `prior_testing` | Tests already run and roughly what they showed. Pairs with `prior_labs`. |
| `hrt_detail` | The specifics when `hrt_status` is `yes` or `suspected` — what, dose, how long, prescribed by whom. |
| `diagnoses` | Conditions **already diagnosed by a clinician**. Never a suspicion, never yours. |
| `coach_notes_for_ai` | The coach's own context for this review — what they want looked at, what they already suspect, what to weight. |

## Filling it in practice

1. `coach_get_lab_intake` first. Most clients have some of it from onboarding.
2. Fill only what you can source. Check-ins, coach notes and the client's intake form are legitimate
   sources; your own inference is not.
3. **Ask the coach for the rest.** An empty field produces a caveated analysis, which is correct. A
   guessed field produces a confident wrong one.
4. `diagnoses` records what a clinician has already established. Writing a suspected condition there
   puts a diagnosis on a health record that nobody made.
5. `coach_notes_for_ai` is where "she has been travelling for six weeks and adherence has been poor"
   belongs — the context that changes how a flat result should be read.

## Worth knowing

The same validation runs for the browser form and for this tool, so what you write here is exactly
what the coach would see if they filled it in themselves — and what they see if they open it later.
Write it as notes on a client's health record, because that is what it is.
