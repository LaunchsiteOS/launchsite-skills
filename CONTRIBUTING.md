# Contributing

The most useful contributions are the least glamorous: a column map for a platform we have not
covered, or a trap you hit that is not written down yet.

## What a skill is

One directory under `skills/`, named for the job it does:

```
skills/<skill-name>/
├── SKILL.md          required
├── references/       optional — tables, enums, column maps
└── scripts/          optional — see the rules below
```

`SKILL.md` opens with YAML frontmatter:

```yaml
---
name: migrate-clients
description: "Move a coach's client roster into LaunchSite OS from another coaching platform — Trainerize, TrueCoach, Everfit, a spreadsheet. Covers reading the export, the 100-row limit, previewing before anything is created, and confirming. Triggers: 'import my clients', 'migrate my roster', 'switching from Trainerize'."
---
```

- **`name` must equal the directory name.** CI checks this.
- **`description` is what makes the skill load at the right moment.** Say what the job is, what the
  skill covers, and include the literal phrases a coach would actually type. A vague description is
  the difference between a skill that fires and one nobody ever sees. Minimum 40 characters; aim for
  two or three sentences.

## House style

Written for a model to follow, and for a coach reading over its shoulder.

- **Second person, imperative.** "Read the phases first", not "the phases should be read".
- **Every rule carries the failure it prevents.** "Chunk to 100" is forgettable. "Chunk to 100 —
  above that it errors and the call fails outright" is not. If you cannot say what goes wrong, the
  rule may not be needed.
- **Bold the load-bearing clause**, not the whole sentence.
- **Name the trap in a heading** when it is the point of a section.
- Link across skills with a relative path: `[launchsite-basics](../launchsite-basics/SKILL.md)`.
- Put exact enums, field lists and column maps in `references/` and link to them. A skill people
  actually read is short; the tables it points at can be long.

Avoid restating what the tool descriptions already say. The server tells the model what
`coach_get_labs` takes. The skill's job is the part nothing else says.

## Scripts

Optional, opt-in, and narrow. A script may:

- Read local files the coach points it at
- Print output to stdout

A script may **not**:

- Make network calls of any kind
- Handle credentials, tokens, or connection details
- Call the LaunchSite API — **the AI makes every tool call, always**
- Write to disk unless the user redirects output
- Require `npm install` or `pip install`

Node standard library, `.mjs`, and a header comment stating plainly what it does and does not do.
Every skill must work with the script deleted.

The reason for all of that: a public repo of scripts that touch a coach's practice is a supply-chain
problem waiting to happen. A script that only parses a file cannot become one.

## Health content

If your skill touches labs, symptoms, supplements or anything clinical, read
[SAFETY.md](SAFETY.md). It is short, and it is not negotiable — the boundary it describes is the one
LaunchSite's own analysis engine already enforces.

## Before you open a PR

```bash
node scripts/check-skills.mjs
```

It fails if a skill names a tool that is not in `tools.json`, links to a skill that does not exist,
has broken frontmatter, or presents a permanently-excluded capability as usable. It warns if a skill
writes without saying what that costs the coach — read those warnings, they are usually right.

**Do not edit `tools.json` by hand.** It is generated from LaunchSite OS (`npm run mcp:export`). If
a tool you need is missing, the export is stale — say so in the PR and it will be regenerated.

If the checker rejects a name you are sure about, that is worth reporting rather than working
around: either the export is out of date or the tool really was renamed, and both matter.

## Adding a platform column map

The most wanted contributions. Add a section to
`skills/migrate-clients/references/platform-columns.md` with:

- Where in that platform a coach finds the export
- A table of its real headers mapped to LaunchSite fields
- **What its export gets wrong** — archived clients included by default, clients with no email, a
  status column that looks like a training phase but is not, dates that are join dates rather than
  birth dates

That last part is the valuable half. Anyone can guess that `Email` maps to `email`.

**Please base it on a real export you have seen.** A guessed column map is worse than none: it
produces an import that looks successful and is wrong.

## Licence

Contributions are MIT, same as the repo.
