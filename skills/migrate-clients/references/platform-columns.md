# What each platform calls these fields

Column maps for the common coaching platforms. Every export is a snapshot of one account's settings,
so **treat these as a starting point, not a specification** — match on the header text you actually
see, and when a header is not on this page, fall back to the generic rules at the bottom.

The target shape is always the same:

| LaunchSite field | Required | Notes |
| --- | --- | --- |
| `full_name` | **yes** | One string. Join split name columns. |
| `email` | **yes** | Their login, and where the welcome goes. |
| `phone` | no | Any format. |
| `date_of_birth` | no | Any common format — normalised server-side. |
| `gender` | no | Free text as the export states it. |
| `current_phase` | no | Must match one of the coach's own phases. Omit if unsure. |

---

## Trainerize

Exports from **Clients → ⋯ → Export** as CSV.

| Export header | Maps to |
| --- | --- |
| `First Name` + `Last Name` | `full_name` (join with a space) |
| `Email` | `email` |
| `Phone` | `phone` |
| `Birth Date` | `date_of_birth` |
| `Gender` | `gender` |
| `Status` (`Active` / `Inactive`) | **not a phase** — see below |

Notes:

- The export includes **inactive and archived clients**. Ask the coach whether they want those; the
  default should be active only, because importing an archived client emails somebody who stopped
  working with them a year ago.
- `Status` is an account state, not a training phase. Do not map it to `current_phase`.
- Trainerize allows clients with no email (in-person clients added manually). Those rows **cannot be
  imported** — an email is the login. Report them so the coach can add addresses.

## TrueCoach

Exports from **Clients → Export Clients**.

| Export header | Maps to |
| --- | --- |
| `Name` (already joined) or `First`/`Last` | `full_name` |
| `Email` | `email` |
| `Phone Number` | `phone` |
| `Birthday` | `date_of_birth` |
| `Gender` | `gender` |
| `Group` / `Tags` | usually the closest thing to a phase — **confirm with the coach** |

Notes:

- TrueCoach `Group` is a free-text grouping coaches use for anything — programme names, gym
  locations, cohorts. It maps to a LaunchSite phase **only if the values happen to match the coach's
  phases**. Check against `coach_get_grading_config` before using it, and omit otherwise.
- Dates commonly export as `MM/DD/YYYY`. Pass them through unchanged.

## Everfit

Exports from **Clients → Export** (CSV or XLSX).

| Export header | Maps to |
| --- | --- |
| `First Name` + `Last Name` | `full_name` |
| `Email` | `email` |
| `Phone` | `phone` |
| `Birthday` / `Date of Birth` | `date_of_birth` |
| `Gender` | `gender` |
| `Client Type` (`Online` / `In-person` / `Hybrid`) | **not a phase** |

Notes:

- Everfit exports XLSX by default. If you cannot read a spreadsheet, ask for CSV, or send the coach
  to the **Data Upload** page which takes files directly.
- Everfit separates **connected** from **pending** clients. Pending clients may have placeholder
  addresses; check for obviously fake domains before importing.

## My PT Hub / Kahunas / PT Distinction and everything else

No fixed map — read the headers and apply these rules:

1. **Name.** One column containing both parts wins. Otherwise join first + last, in that order. A
   column called `Client`, `Full Name`, `Name`, or `Member` is the name.
2. **Email.** The column whose values contain `@`. If two columns do, prefer the one headed
   something like `Email`/`Login`/`Username` over an emergency-contact address — **importing an
   emergency contact's email makes that person the client.**
3. **Phone.** Mostly digits, `+`, spaces, dashes, parentheses.
4. **Date of birth.** A date column headed `DOB`, `Birth*`, or `Born`. A date column headed
   `Joined`, `Start*`, `Created`, or `Last active` is **not** a birth date — that mistake puts a
   2024 date of birth on a real client.
5. **Phase.** Only from a column whose values actually match the coach's phases. When in doubt,
   omit it; the entry phase is the correct default.

## Traps worth naming

- **Duplicate emails inside one export.** Two rows, same address — LaunchSite skips the second, but
  tell the coach rather than letting it look like a lost client.
- **Trailing whitespace and smart quotes** around addresses from spreadsheet copy-paste. Trim.
- **`N/A`, `-`, `none`, `unknown`** in an optional column. These are empty. Omit the field; do not
  store the literal string on a client record.
- **A "Coach" or "Trainer" column** in a multi-coach export. LaunchSite imports into the authorizing
  coach's own tenant — every row lands on them regardless. If the export covers a whole team, say
  so and ask which rows are theirs.
