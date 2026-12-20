---
title: "Case Study: Reference-Checking Automation"
description: Designing and prototyping an automated reference-request workflow for safeguarding-regulated recruitment — as-is process, workflow design, dashboard, and what a prototype can and can't show.
---

# Case Study: Reference-Checking Automation

**Context:** recruitment for any role that carries a safeguarding requirement — care, education, healthcare, and similar regulated sectors all share the same shape of problem. Reference checks are a regulatory gate in these roles — a candidate can't be confirmed until references are back — but requesting, chasing and triaging them was manual: one person emailing referees, re-checking inboxes, and guessing which requests had gone quiet. The prototype here is built against a care-sector employer as one concrete example, but the business rules (chase cadence, escalation, concern detection) aren't care-specific — the same design applies to any safeguarding-regulated hiring process with a swap of the sector profile. Client identity, candidate names and referee organisations are fictional throughout; this is a prototype built to demonstrate the design, not a record of a live deployment.

**My role:** Business Analyst — process mapping, business rule definition, workflow build (n8n), data model, cross-check prompt design, and dashboard build.

## Problem

Reference requests were sent and chased by hand, with no shared view of where each candidate stood:

1. **No consistent chase cadence.** Follow-ups happened when someone remembered, not on a schedule — so some referees went five weeks without a nudge while others got chased twice in a week.
2. **No escalation point.** A reference that had gone quiet for a month looked the same in the inbox as one sent yesterday — nothing flagged it to a recruiter until a candidate's start date was already at risk.
3. **Inconsistent referee details went unchecked.** The application form captures employment history and referee contacts in structured fields, but nothing checked them against each other before a request went out — a date gap between two roles, an employer mismatch, or a referee's email that was clearly a generic HR inbox rather than the named manager could all slip through unnoticed.
4. **Concerning references weren't separated from routine ones.** A safeguarding flag or a "would not re-employ" answer sat in the same pile as a clean reference, with no signal pulling it to the top.

## What I Did

| Stage | Output |
|---|---|
| Elicitation | Mapped the as-is process end to end: application → cross-check → request → chase → capture → decision |
| Business rules | Defined the chase cadence and escalation points: weekly follow-ups from day 7, a recruiter flag and automatic pause at day 14 if there's still no reply, and escalation to a recorded risk assessment at day 42 if the row hasn't been resumed |
| Data model | A Reference Tracker (one row per referee) and an Event Log, with a fixed set of statuses so every request can only be in one state at a time |
| Extraction | An LLM cross-check (temperature 0) that reads a candidate's employment and referee details and flags inconsistencies — date gaps or overlaps, employer mismatches, generic referee emails — before a request goes out |
| Workflow build | A set of n8n workflows covering the full chain: cross-check referee details → send the request once a candidate reaches interview-passed → capture and classify the reply → chase on schedule, flag at day 14, escalate at day 42 → alert on error |
| Delivery | A decision-first dashboard surfacing what needs action now, ageing by day-band, and weekly request/reply volume |

![Reference-checking dashboard — decision-first view: what needs action now, status counts, and the candidate register. All names and data are fictional.](../assets/img/reference-checks-dashboard-overview.jpg)
*Dashboard, top of page. All candidate and referee names are fictional.*

## How It's Built

Five n8n workflows cover the chain end to end — each one reads or writes the same two sheets (Reference Tracker, Event Log), so every row has a single source of truth regardless of which workflow last touched it.

![Workflow 1 — application intake: reads a new application, builds the cross-check prompt, calls the Claude API, builds referee rows, writes to the Reference Tracker and Event Log, and routes to a recruiter alert if the cross-check flags something for review.](../assets/img/workflow-1-application-crosscheck.png)
*Workflow 1 — intake and cross-check. The branch after "Needs recruiter review?" is what catches a date gap or employer mismatch before a request ever goes out.*

![Workflow 2 — sends the reference request once a candidate is marked interview-passed, handles send failures and bounces, and closes rows that don't progress to interview.](../assets/img/workflow-2-send-on-interview-passed.png)
*Workflow 2 — the request only fires on "interview passed", a rule-based gate, not an AI judgement call.*

![Workflow 3 — captures an incoming reply, matches it to its Tracker row by reference ID (matched, duplicate, or unmatched), and routes concerning answers straight to a recruiter alert.](../assets/img/workflow-3-capture-reply.png)
*Workflow 3 — "Any concern flagged?" is the gate that pulls a safeguarding answer or a low rating out of the routine pile.*

![Workflow 4 — a daily scheduled run that classifies every open row by elapsed days and routes it to a follow-up, the day-14 flag, the day-42 escalation, or a resume path.](../assets/img/workflow-4-followup-flag-escalate.png)
*Workflow 4 — this is the day-14/day-42 business rule as it actually runs: "Route by action" is a four-way split, not a single if/else.*

![Workflow 5 — a daily summary email to the recruiter, built from the current state of the Reference Tracker.](../assets/img/workflow-5-daily-summary.png)
*Workflow 5 — the one proactive push a recruiter gets, so the dashboard isn't the only place the status is visible.*

## Traced: One Candidate End to End

Rather than describe the loop, here's one fictional candidate — Jordan Blake — followed through every stage the system actually ran.

![Application form — Jordan Blake's submission to the fictional "GC Limited" job posting, one of three pages capturing role details, employment history and referee contacts.](../assets/img/jordan-blake-app1-personal-redacted.png)
*1. Candidate submits the application.*

![Application needs review email — the cross-check flags four real inconsistencies: a non-independent character referee, all three referees sharing one email address, and two conflicting employment dates.](../assets/img/jordan-blake-application-review-redacted.png)
*2. Workflow 1's cross-check catches it immediately — not a hypothetical: it's flagging three fabricated inconsistencies planted in this test application on purpose, alongside a shared-email pattern it found unprompted.*

![Reference-request email for Jordan Blake, sent after the recruiter marked the candidate "Interview passed" — includes a direct link to the referee form with the reference ID pre-filled.](../assets/img/jordan-blake-request-email.png)
*3. Workflow 2 sends the request only once "Interview passed" is set — a rule-based gate, not an AI judgement call.*

![Employment Reference Request form — the reference ID field is pre-filled and locked, so a referee can't submit against the wrong candidate.](../assets/img/jordan-blake-referee-form-blank.png)
*4. The referee's form, reached from the email link, with the reference ID already locked in.*

![Reference Tracker — Jordan Blake's three referee rows, two marked "Received" and one still "Request sent".](../assets/img/jordan-blake-tracker1-redacted.png)
*5. Two of three replies land in the Tracker; the third is left outstanding on purpose, to show the system not resolving everything at once.*

![Reference Tracker, scrolled right — the cross-check's full list of flagged inconsistencies for this candidate's application, alongside each referee's reply status.](../assets/img/jordan-blake-tracker2-redacted.png)
*The same row, scrolled right: the cross-check's original flags sit next to the reply data a recruiter actually needs to act on.*

![Event Log — three "Reference request sent" entries for Jordan Blake's referees, each with its own timestamp.](../assets/img/jordan-blake-eventlog-redacted.png)
*6. Every state change is logged — this is what lets a second person pick up the case without asking the first what happened.*

![Daily summary email — 3 sent today, 2 received today, 0 need action, 33 total rows across the test sheet.](../assets/img/jordan-blake-daily-summary.png)
*7. Workflow 5's daily summary, the same day — confirms the count against what's actually in the Tracker.*

## Result

The prototype runs the full loop end to end on fictional test data: an application comes in, its referee details are cross-checked for inconsistencies before anything is sent, a request goes out, a scheduled chase fires if there's no reply, and a reply is captured and classified without anyone re-reading an inbox.

- **One register, one state.** Every referee sits in exactly one of: awaiting reply, needs action, concern, or clear — replacing a shared inbox with a tracker a recruiter can scan in seconds.
- **A fixed cadence instead of ad-hoc chasing.** Weekly follow-ups fire from day 7; at day 14 with still no reply, the row is flagged to a recruiter and automated chasing pauses, instead of a recruiter discovering the silence only when a candidate's start date is already at risk.
- **Concerns surface automatically.** A reply is treated as a concern if the referee reports a safeguarding issue, would not re-employ the candidate, or rates them 2/5 or lower — any of those routes the row to the top of "Do next" rather than waiting to be spotted.

![Dashboard detail — weekly requests-vs-replies trend and an ageing breakdown by day-band, including the day-14 and 42+ escalation points.](../assets/img/reference-checks-dashboard-trend-ageing.jpg)
*The ageing view: the day-band breakdown is what drives the day-14 flag and the day-42 escalation.*

## What It Doesn't Prove

This is a working prototype on fictional data, not a measured production result — there's no before/after chase-time figure to report, because there's no "before" to compare against on real recruitment volume. The cross-check prompt was tested against sample applications designed to cover common inconsistency patterns (date gaps, employer mismatches, generic referee emails), not a representative sample of how real candidates' referee details actually vary; a live rollout would need a period of human-reviewed output before trusting its flags unattended. The concern rules (safeguarding keyword, re-employment answer, score threshold) are a first pass agreed with no live safeguarding lead sign-off — in a real deployment those thresholds are a decision for whoever owns safeguarding policy, not a default to inherit from a prototype.

## Two BA Decisions Worth the Space

**The day-14 flag pauses the chase, but day 42 is never a quiet close.** Once a recruiter is flagged, automated follow-ups stop by default — chasing a referee for another three weeks while a human hasn't even looked yet wastes goodwill the request will need later. But that pause has one job only, and it isn't to let the row drop: if day 42 arrives with no recruiter action recorded, the row doesn't sit there unresolved or silently expire — it escalates to a status that names the gap as a safe-recruitment risk requiring a documented decision, never a default outcome.

**A cross-check, not an auto-trusted extraction.** The AI step doesn't parse free text into referee records and send on trust — the form's structured fields already give deterministic referee data. What the AI step does is flag inconsistencies a human might miss across two employment references and a character reference: a date gap between roles, an employer name that doesn't match, a referee email that looks like a generic team inbox rather than the named manager. It surfaces questions for a recruiter to resolve; it never decides a reference is fine.

<sub>Last updated: {{ page.last_updated }}</sub>
