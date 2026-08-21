---
name: import-crm-leads
description: "Bring sales leads and contacts into the LaunchSite OS CRM — from a spreadsheet, an old CRM export, a lead-magnet list, DMs, or an event sign-up sheet. Covers pipeline stages, lead sources for attribution, deduplication, and the 100-row cap that truncates silently. Triggers: 'import my leads', 'add these contacts to the CRM', 'bring my pipeline over', 'upload my lead list', 'add prospects', 'import contacts'."
---

# Bringing leads into the CRM

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

**Leads are not clients.** A lead is somebody who has not bought yet; a client is on the roster with
a login. Importing a paying client as a lead leaves them out of every coaching workflow, and
importing a cold lead as a client **emails them a welcome and creates them an account**. If the list
is people the coach already coaches, use [migrate-clients](../migrate-clients/SKILL.md) instead.

Ask which it is when the list is mixed. Most old-CRM exports are.

## The cap truncates silently

`crm_import_contacts` takes **100 contacts**. Above that it does **not** error — it quietly keeps the
first 100 and discards the rest, and the reply looks like a success.

This is the opposite of `coach_import_clients`, which errors. Do not carry the habit across.

**Chunk to 100 yourself, explicitly, and count what you sent against what came back.**

## Set up attribution first

Do these before importing, because neither can be applied retroactively without re-touching every
row:

```
crm_list_stages          -> which stage should these start in?
crm_create_lead_source   -> where did this batch come from?
```

**The lead source is the step coaches skip and regret.** It is what makes `crm_source_outcomes` and
`crm_why_we_lose` able to answer "which channel actually produces clients" later. A batch imported
without one is permanently invisible to that question.

Pass `source` at the top level to apply it to every row that does not carry its own, or set it per
row when the export says where each person came from.

If the coach does not name a stage, rows land in the **first stage of the pipeline**. Check that is
what they want — dropping 300 warm leads into "New enquiry" undoes months of qualification.

## Row shape

```json
{
  "name": "Dana Whitfield",
  "email": "dana@example.com",
  "phone": "+1 555 0142",
  "source": "Instagram DM",
  "notes": "Asked about the 12-week programme in March",
  "value_cents": 150000
}
```

- **`name` is the only required field.** A row without one is skipped.
- **`value_cents` is in CENTS.** A $1,500 deal is `150000`. Sending `1500` records a $15 lead and
  quietly wrecks every pipeline forecast the coach looks at. When the export has a currency column,
  multiply by 100 — and if the amounts carry a currency symbol that is not the coach's, ask rather
  than assuming parity.
- `notes` is the right home for anything the export carried that has no field of its own. Do not
  discard it; do not invent a custom field for it.

## Deduplication is automatic

Contacts already in the pipeline are **skipped, not duplicated** — matched on the same email, or the
**same last ten digits of a phone number**.

Two consequences worth telling the coach:

- The same list imported twice is harmless. Retry a failed batch freely.
- The last-ten-digits rule means two people sharing a landline (a couple, a household) can collapse
  into one. If the list plausibly contains those, check the skipped count against what you expected
  rather than assuming every skip was a true duplicate.

`crm_find_duplicates` finds ones that already exist under different spellings.

## When to send them to the app instead

MCP has no file transport. For a **CSV, a screenshot, or a whole CRM export**, the coach's own
**CRM → Import** page is better and you should say so: it does column mapping, a duplicate
reconciliation step, and a review table before anything is written.

That page also handles what this tool cannot touch at all — importing **automations, AI agents,
forms and funnels** from an old CRM. If the coach is moving a whole system rather than a contact
list, point them there.

## After the import

```
crm_pipeline_overview     confirm the counts landed where expected
crm_apply_label           tag the batch so it can be worked as a cohort
crm_enroll_workflow       start a nurture sequence
```

**Enrolling a workflow can send messages.** Say how many people it will contact before doing it —
importing 300 leads and enrolling them in a welcome sequence is 300 messages, and the leads may not
remember giving the coach their address.

Both of those last two **change state that already exists** rather than only adding to it.
`crm_apply_label` and `crm_enroll_workflow` are marked destructive for that reason: enrolling
somebody who is already in a sequence moves where they are in it, and applying labels in bulk is
easy to do to the wrong cohort and tedious to unpick. **Confirm the batch before either** —
`crm_search_leads` to see exactly who is in scope first.
