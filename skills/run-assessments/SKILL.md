---
name: run-assessments
description: "Send scored assessments to clients in LaunchSite OS, put them on a re-assessment schedule, and read the results as a change over time. Covers how an assessment differs from a check-in form, why a delta between two different instruments is meaningless, and the line between a coaching summary and a clinical score. Triggers: 'send her an assessment', 'reassess him', 'burden score', 'how did she score', 'put that on a repeat', 'intake questionnaire', 'assessment results'."
---

# Scored assessments

Read [launchsite-basics](../launchsite-basics/SKILL.md) first if you have not.

## An assessment is not a check-in form

Coaches use both words loosely. The tools do not.

| | Assessment | Check-in form |
| --- | --- | --- |
| Shape | Long, sectioned, **scored** | A handful of questions |
| When | One sitting, occasionally | Appended to the weekly check-in |
| Where it lands | **Its own task** in the client's app | Inside their check-in |
| Notifies | Yes, plus a card in the message thread | With the check-in |
| Built with | `coach_list_assessments` and the tools below | [build-templates](../build-templates/SKILL.md) |

If the coach wants a question answered **every week**, that is a check-in form field. If they want a
**scored instrument** repeated occasionally to measure change, that is an assessment.

Getting this wrong is annoying in one direction and useless in the other: a 60-question scored
instrument every week gets abandoned by week three, and a scored instrument buried in a check-in
never produces a comparable total.

## Sending one

```
coach_list_assessments                    the coach's own saved ones + LaunchSite presets
coach_assign_assessment_to_client         client_id*, template_id | preset_key, repeat_days
```

Pass **either** `template_id` (one of the coach's own, from `coach_list_assessments`) **or**
`preset_key` (a ready-made one). Not both.

**One client per call.** There is no bulk assign here — for a cohort, loop deliberately and tell the
coach how many people you are about to notify, because each one lands as a task, sends a
notification, and posts a card in that client's message thread.

Set `repeat_days` at assign time to put it straight onto a schedule, rather than assigning now and
scheduling in a second call.

## Re-assessment schedules

```
coach_list_client_assessments   client_id     outstanding, completed, any repeat schedule
coach_set_assessment_cadence    client_id*, assignment_id*, repeat_days | stop_repeating   (destructive)
```

Get the `assignment_id` from `coach_list_client_assessments` — **never guess it**.

`repeat_days` is **1–365**. `stop_repeating: true` clears it back to a one-off.

One property worth telling the coach, because it removes a worry they usually have:

> Each time the schedule comes round, **the same assessment is re-activated** and the client
> notified. It is never a second copy — an unfinished one is simply put back in front of them.

So a client who ignored it does not accumulate five copies. Their history stays one clean series,
which is what makes the deltas below readable.

**Pick the interval from the instrument, not the calendar.** Something measuring training readiness
might move in two weeks; something measuring quality of life or symptom burden will not move
meaningfully in less than eight to twelve. Re-running an instrument faster than it can change
produces noise the coach then has to interpret.

## Reading results

```
coach_get_client_assessment_results   client_id*, limit
```

Returns, **grouped per instrument**: total burden, how it moved against the client's previous go at
**the same** assessment, and the heaviest sections.

> **The grouping is the point.** A delta between two *different* questionnaires is a number that
> means nothing. Never subtract a score on one instrument from a score on another, and never present
> "burden improved" across a switch of instrument — that is an artefact of changing the ruler.

What to actually report:

- **The direction on that instrument**, with the interval. "Down 14 points over 10 weeks."
- **The heaviest sections**, because that is the coachable part. A total is a headline; sections are
  where the work is.
- **Whether there is a prior at all.** A first assessment has no delta. Say "baseline" rather than
  implying a change.

## The line this must not cross

The tool states it plainly, and so must you:

> **Burden is a summary for a coaching conversation. It is never a clinical, severity, or diagnostic
> score.**

So:

- **Never call a score a severity level**, a grade, or a stage.
- **Never map a total onto a condition.** A high burden is not a diagnosis and not a screen result.
- **Never compare a client's score to a population norm** or a cutoff. These instruments as used
  here have no validated cutoffs attached.
- **Do describe the trend and the heavy sections**, and what the coach might do about them.

If sections covering mood, disordered eating, or anything clinical come back heavy, **surface that
to the coach plainly and route it** — that is a referral conversation, not a programming one. See
[SAFETY.md](../../SAFETY.md).

## A worked example

> **Coach:** Reassess Marcus, it's been a few months since intake.

**1. Find out what he already has** — the same instrument is what makes a comparison possible:

```
coach_search_clients "Marcus"           → client_id
coach_list_client_assessments { client_id }
```

Say he completed an intake assessment 14 weeks ago, no repeat schedule, nothing outstanding.

**2. Re-send the same one.** Do not pick a different instrument because it looks better —
that discards the baseline:

```json
coach_assign_assessment_to_client {
  "client_id": "<Marcus>",
  "template_id": "<the SAME template he did at intake>",
  "repeat_days": 90
}
```

Setting `repeat_days: 90` here means this is the last time anyone has to remember to do it.

**3. Tell the coach what just happened**, in the terms he will experience:

> Sent Marcus the same intake assessment he completed 14 weeks ago, and put it on a 90-day repeat.
> It's landed as a task in his app, he's been notified, and there's a card in his thread. When he
> completes it I can read the change against his baseline.

**4. Once he completes it:**

```
coach_get_client_assessment_results { client_id, limit: 5 }
```

> Marcus's burden is down 14 points against his intake 14 weeks ago on the same instrument. Sleep
> and energy carried most of the improvement. Digestive symptoms are unchanged and are now his
> heaviest section — worth being the focus of the next block.
>
> That's a coaching summary, not a clinical score.

Then record the decision with `coach_add_coach_note`, and if the digestive finding is going to shape
programming, save it as a durable fact —
[teach-your-methodology](../teach-your-methodology/SKILL.md).

## Related

- [client-progress-review](../client-progress-review/SKILL.md) — assessments as one input among many
- [onboard-a-new-client](../onboard-a-new-client/SKILL.md) — the intake assessment as a baseline
- [build-templates](../build-templates/SKILL.md) — check-in forms, which are the other thing
