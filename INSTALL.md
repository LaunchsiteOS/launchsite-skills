# Installing

You need two things: a **LaunchSite connection** and **these skills**. The connection does the work;
the skills tell your AI how to use it well.

## First — connect LaunchSite

Skip this if your AI already reaches your practice.

In LaunchSite, open **Settings → Integrations → Connected AI** and copy the address shown there. It
looks like `https://mcp.launchsite-os.com/api/mcp`. **Take it from that page**, not from here — that
page always shows the right one for your account.

| Your AI | How |
| --- | --- |
| **Claude** (web or desktop) | Settings → Connectors → Add custom connector, paste the address |
| **Claude Code** | `claude mcp add --transport http launchsite <address>` |
| **Codex** | `codex mcp add launchsite --url <address>` then `codex mcp login launchsite` |
| **ChatGPT** | Requires Developer mode; add it as a custom connector |

You will be sent to LaunchSite to sign in and approve. **Check the domain on that screen** — it
shows where your browser will return to. If it is not an address you recognise, stop.

In Claude, you also have to switch the connection on **in each conversation** — the **+** or tools
menu. Connecting once does not enable it everywhere.

## Then — install the skills

### Claude Code

Clone into your skills directory:

```bash
git clone https://github.com/LaunchsiteOS/launchsite-skills.git ~/.claude/skills/launchsite
```

Claude Code reads `SKILL.md` from each subdirectory. To update:

```bash
cd ~/.claude/skills/launchsite && git pull
```

This is the best experience: your AI can read your export files directly, and the optional scripts
run without extra setup.

### Claude Desktop and claude.ai

Upload the skills through **Settings → Capabilities → Skills**. Each skill is its own folder — upload
the ones you want, or all of them.

Everything works here except reading files off your computer. Where a skill would read a CSV, paste
the rows into the conversation instead — the skills are written to handle both, and say which parts
change.

### Codex

Codex has no skills system. Copy the contents of the `SKILL.md` files you want into your
`AGENTS.md`, or point Codex at the cloned repo and ask it to read the relevant skill before starting
a job.

Start with `skills/launchsite-basics/SKILL.md` — it is the one that pays for itself everywhere else.

## Check it worked

Ask your AI:

> How many of my clients missed a check-in this week?

If it answers with real names, the connection is live. Then:

> I want to move my clients over from Trainerize.

If it starts by reading your phases and tells you it will preview before creating anything, the
skills are loaded.

## The optional scripts

One skill ships a script: `skills/migrate-clients/scripts/normalize-roster.mjs`, which turns a
messy export CSV into clean import rows.

**What it does:** reads one local file, prints JSON.
**What it does not do:** touch the network, know your credentials, reach LaunchSite, or write to
disk.

It needs Node (which you already have if you use Claude Code) and no `npm install`. Every skill
works without it — it exists because hand-transcribing 300 email addresses through a model is where
typos come from.

```bash
node skills/migrate-clients/scripts/normalize-roster.mjs clients.csv --platform trainerize
```

## When something stops working

**"It can't see my clients."** The connection is not switched on in *that* conversation. Check the
**+** menu.

**"It says a tool doesn't exist."** Your AI has cached an old tool list and LaunchSite cannot push
updates. **Remove the LaunchSite connector and add it back once.** This also fixes permissions you
thought you had already granted.

**"It keeps asking me to approve things I already allowed."** Same fix — one clean reconnect.

**"It says my subscription doesn't permit access."** Connected AI needs an active subscription or
trial. Check Settings → Billing.

**"It stopped part-way through an import."** You have probably spent the day's usage allowance. The
refusal says which window ran out and when it resets. Nothing was half-written — each call either
completed or did not.

## Your data

What you ask, and what LaunchSite sends back, goes to whichever AI provider you chose and is handled
under **their** terms. LaunchSite records which action ran and whether it succeeded, not your
prompts.

If your clients' health information is involved, that is worth a moment's thought before connecting,
and worth checking your own obligations.
