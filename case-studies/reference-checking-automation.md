---
title: "Case Study: Reference-Checking Automation"
description: Designing and prototyping an automated reference-request workflow for a care-sector recruitment process — as-is process, workflow design, dashboard, and what a prototype can and can't show.
---

# Case Study: Reference-Checking Automation

**Context:** a UK domiciliary/residential care provider's recruitment process. Reference checks are a regulatory gate — a candidate can't be confirmed into a care role until references are back — but requesting, chasing and triaging them was manual: one person emailing referees, re-checking inboxes, and guessing which requests had gone quiet. Client identity, candidate names and referee organisations are fictional throughout; this is a prototype built to demonstrate the design, not a record of a live deployment.

**My role:** Business Analyst — process mapping, business rule definition, workflow build (n8n), data model, extraction-prompt design, and dashboard build.

## Problem

Reference requests were sent and chased by hand, with no shared view of where each candidate stood:

1. **No consistent chase cadence.** Follow-ups happened when someone remembered, not on a schedule — so some referees went five weeks without a nudge while others got chased twice in a week.
2. **No escalation point.** A reference that had gone quiet for a month looked the same in the inbox as one sent yesterday — nothing flagged it to a recruiter until a candidate's start date was already at risk.
3. **Employment history was free text.** Candidates described who to contact in a paragraph on the application form, not structured fields — so building a referee list meant reading every application by hand before a single email could go out.
4. **Concerning references weren't separated from routine ones.** A safeguarding flag or a "would not re-employ" answer sat in the same pile as a clean reference, with no signal pulling it to the top.

## What I Did

| Stage | Output |
|---|---|
| Elicitation | Mapped the as-is process end to end: application → extraction → request → chase → capture → decision |
| Business rules | Defined the chase cadence and escalation points: weekly follow-ups from day 7, a recruiter flag at day 14 if there's still no reply, and the request closes at day 42 |
| Data model | A Reference Tracker (one row per referee) and an Event Log, with a fixed set of statuses so every request can only be in one state at a time |
| Extraction | An LLM prompt (temperature 0) that reads a candidate's free-text employment history and returns structured referee records — name, organisation, role, dates, contact details |
| Workflow build | Four n8n workflows: extract referees from the application → send the request once a candidate reaches interview-passed → capture and classify the reply → chase on schedule and raise the day-14 flag |
| Delivery | A decision-first dashboard surfacing what needs action now, ageing by day-band, and weekly request/reply volume |

![Reference-checking dashboard — decision-first view: what needs action now, status counts, and the candidate register. All names and data are fictional.](../assets/img/reference-checks-dashboard-overview.jpg)
*Dashboard, top of page. All candidate and referee names are fictional.*

## Result

The prototype runs the full loop end to end on fictional test data: an application with free-text employment history goes in, structured referee records come out, a request is sent, a scheduled chase fires if there's no reply, and a reply is captured and classified without anyone re-reading an inbox.

- **One register, one state.** Every referee sits in exactly one of: awaiting reply, needs action, concern, or clear — replacing a shared inbox with a tracker a recruiter can scan in seconds.
- **A fixed cadence instead of ad-hoc chasing.** Follow-ups fire on day 7, 14, 21, 28 and 35; a recruiter is flagged automatically at day 14 if a referee still hasn't answered, instead of discovering it when a candidate's start date is already at risk.
- **Concerns surface automatically.** A reply is treated as a concern if the referee reports a safeguarding issue, would not re-employ the candidate, or rates them 2/5 or lower — any of those routes the row to the top of "Do next" rather than waiting to be spotted.

![Dashboard detail — weekly requests-vs-replies trend and an ageing breakdown by day-band, including the day-14 and 42+ escalation points.](../assets/img/reference-checks-dashboard-trend-ageing.jpg)
*The ageing view: the day-band breakdown is what drives the day-14 flag and the day-42 close.*

## What It Doesn't Prove

This is a working prototype on fictional data, not a measured production result — there's no before/after chase-time figure to report, because there's no "before" to compare against on real recruitment volume. The extraction prompt was tested against sample applications designed to cover common phrasings (single role, multiple roles, a referee contact buried mid-paragraph), not a representative sample of how real candidates actually write; a live rollout would need a period of human-reviewed extraction before trusting it unattended. The concern rules (safeguarding keyword, re-employment answer, score threshold) are a first pass agreed with no live safeguarding lead sign-off — in a real deployment those thresholds are a decision for whoever owns safeguarding policy, not a default to inherit from a prototype.

## Two BA Decisions Worth the Space

**The day-14 flag doesn't stop the chasing.** An earlier design had the recruiter flag pause automated follow-ups, on the logic that a human was now on it. That's the wrong default for a regulated process: a flag tells a recruiter there's a problem, it doesn't guarantee they act on it today, and a paused chase sequence silently waiting on a person is how requests go quiet for good. Follow-ups keep running on schedule unless someone explicitly pauses the row — the automation never assumes a flag was seen.

**Extraction output is never auto-trusted into the send step.** The LLM extraction returns structured referee records, but nothing sends a request straight off that output. A human reviews the extracted referee list against the original free-text answer before the first email goes out, because a wrongly parsed email address doesn't fail loudly — it fails as a reference that silently never arrives.

<sub>Last updated: {{ page.last_updated }}</sub>
