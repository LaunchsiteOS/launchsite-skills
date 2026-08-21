# LaunchSite Coach Skills

Agent Skills for coaches who have connected Claude to [LaunchSite OS](https://launchsite-os.com).

LaunchSite's Connected AI server exposes **213 tools** to your AI. That is a lot of capability and
very little guidance — your AI knows that `coach_import_clients` exists, but not that it previews
unless you confirm, that it caps at 100 rows, or that confirming emails every one of your clients.

These skills carry that knowledge. Install them once and your AI stops improvising the parts that
matter.

```
skills/
├── launchsite-basics/          Ground rules — load this one first
├── migrate-clients/            Move a roster in from Trainerize, TrueCoach, Everfit, anywhere
├── migrate-check-in-history/   Backfill past check-ins without silently dropping the answers
├── import-crm-leads/           Bring leads into the CRM with attribution intact
├── build-templates/            Workouts, meal plans, forms, habits, supplements — real enums
├── review-bloodwork/           Run and interpret lab work, inside the coaching boundary
├── weekly-check-in-review/     The weekly pass, ordered to not burn your usage allowance
└── onboard-a-new-client/       One client, set up end to end
```

## Getting started

1. **Connect LaunchSite to your AI** if you have not — Settings → Integrations → Connected AI in
   LaunchSite gives you the address and the steps.
2. **Install these skills** — see [INSTALL.md](INSTALL.md). Claude Code, Claude Desktop, claude.ai
   and Codex are all covered.
3. **Ask for what you want in your own words.** "Move my clients over from Trainerize." "Review
   Dana's labs." "Do my check-ins." The right skill loads itself.

## What these are not

- **Not a way in.** A skill is instructions, not access. Everything still runs through your own
  authorised connection, as you, with your permissions and your plan.
- **Not a way around anything.** Deletes, billing, ownership, credentials and bulk messaging are
  refused by the server no matter what a skill says.
- **Not automatic.** Your AI still asks you before it changes anything, and that prompt is the only
  confirmation — LaunchSite does not add a second one. These skills are written to make sure you
  are told what a change will do *before* the prompt appears.

## Why the traps are the point

Most of what is written down here is not the happy path. It is the specific ways each job goes
quietly wrong:

- `coach_import_check_in_history` files each answer under a **field id that is configurable per
  coach**. Send a value under an id your account does not use and it is dropped with no error — the
  import reports success and your check-ins arrive carrying nothing but dates.
- `crm_import_contacts` takes 100 contacts and **silently discards the rest**. Its coach-side
  counterpart errors instead. Same limit, opposite behaviour.
- Assigning your **intake form** as a check-in form makes a client's weekly check-in the 15-question
  onboarding questionnaire, every week. The server refuses this now; the skill explains why you have
  nothing to assign until you build a real one.
- `coach_search_knowledge_base` without a `client_id` silently excludes that client's own AI
  Memories — your standing instructions for them — and answers confidently anyway.

Every one of these is written down because it is not discoverable from the tool list.

## Keeping it honest

`tools.json` is the published tool contract, exported from LaunchSite OS. CI runs
[`scripts/check-skills.mjs`](scripts/check-skills.mjs) on every push and fails if a skill names a
tool that does not exist, links to a skill that is not here, or presents a permanently-excluded
capability as usable.

That check exists because a skill confidently naming a tool that was renamed six months ago is
indistinguishable, from inside a conversation, from the product being broken.

```bash
node scripts/check-skills.mjs
```

## Contributing

Yes, please — particularly column maps for platforms we have not covered (My PT Hub, Kahunas, PT
Distinction, Hevy Coach) and skills for the `launchpoint_*` gym-operations tools, which v1 does not
touch.

Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and [SAFETY.md](SAFETY.md) if your skill touches
health data. Both are short.

## Related

LaunchSite also has an **in-app AI Skills library** — a different thing, installed with one click
inside LaunchSite, which shapes the assistant built into the app. These skills are for your own AI
client talking to LaunchSite from outside. The two overlap in subject and do not interfere.

## Licence

MIT — see [LICENSE](LICENSE).
