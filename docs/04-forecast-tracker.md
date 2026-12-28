# 04 · Forecast Tracker & Temporal Intelligence

> Planning snapshot from [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) on 2026-12-28. [Open source document](https://app.notion.com/p/4446d16635bc81c2b14edd733dbc7224). Notion remains the living project reference. Only repository creation status has been reconciled in the infrastructure and roadmap snapshots; implementation is not started.

**Priority module specification · Real persistence required**

# Product purpose

The [Forecast Tracker](https://singularityarchive.io/#Forecasts) is one of the most valuable modules. It records attributable statements about the future and provides ways to revisit them as evidence changes.

# Observed reference interface

The public tracker displayed 36 archive predictions and included:

- Filters by person, topic and year.
- Newest, oldest and most provocative sorting.
- Previous and next navigation, current position and view-all control.
- Prediction details.
- Agree, disagree and unsure voting.
- Reader-submitted predictions and community tab.
- Supporting and opposing perspectives.
- Original evidence.
- Outcome status and timeline.

Individual prediction pages contain the attributed person, original date, clearly labeled editorial summary, voting affordances, discussion link, share action, expandable status/timeline/source section and previous/next prediction navigation. No vote was submitted during the audit.

# Dedicated priority workstream

| Capability | Required behavior |
| --- | --- |
| Prediction library | All authorized accessible historical forecast records |
| Advanced filters | Person, topic, date, horizon and status |
| Prediction detail | Original source, conditions and evidence |
| Reader voting | Agree, disagree and unsure |
| Forecast lifecycle | Pending, review and resolution states |
| Comparative views | Supporting and opposing viewpoints |
| Historical timelines | Track revisions and evidence over time |
| Editorial controls | Approve, monitor and resolve forecasts |

For day one, the forecast tracker should include genuine database persistence rather than simulated voting or hardcoded state.

# Prediction lifecycle

1. **Forecast captured:** Identify the original attributed statement.
2. **Resolution criteria defined:** Establish a measurable outcome and deadline.
3. **Evidence monitored:** Track relevant developments longitudinally.
4. **Forecast evaluated:** Compare the outcome against the stated conditions.
5. **Resolution published:** Record the decision, evidence and any uncertainty.

| Status | Meaning |
| --- | --- |
| Pending | Evaluation period remains open; unresolved when adjudication is outstanding |
| Under review | New evidence requires assessment |
| Fulfilled | Defined conditions have been satisfied |
| Partially fulfilled | Some, but not all, conditions were met |
| Not fulfilled | Evidence contradicts the defined outcome |
| Revised | Original forecaster updated the claim |
| Unresolvable | The prediction cannot be objectively adjudicated |

Conditional forecasts remain conditional. A date passing is not itself proof of fulfillment or failure; resolution criteria and source evidence must be reviewed.

# Data and editorial controls

- Store original statements separately from editorial paraphrases.
- Preserve source URL, author, publication date, exact quotation or passage/timecode, and affiliation at publication.
- Record target horizon, conditions, measurable resolution test, topics, related forecasts and evidence.
- Maintain versioned revisions and dated editorial review.
- Store each vote with identity/appropriate rate limits and enforce one valid vote per configured rule.
- Keep private vote identity distinct from aggregated public counts.
- Prevent unauthorized updates to forecast status or published evidence.
- Publish transparent status and resolution notes.

The platform must avoid claiming a prediction is correct merely because similar statements or supporting opinions exist.

# Proposed advanced capabilities

Forecaster track records, calibration scoring, historical prediction comparisons, consensus versus contrarian forecasts, prediction revisions over time, probabilistic forecasting and AI-generated evidence alerts.

Live forecasting and evidence monitoring agents can be added incrementally once the foundational data model and editorial controls are reliable.

# Day-one acceptance checks

- [ ] Forecast list and individual record views navigate correctly.
- [ ] Displayed counts equal actual queried records.
- [ ] All filters and sorting combinations produce consistent results.
- [ ] Previous/next and view-all navigation work in filtered context.
- [ ] Votes persist and duplicate voting rules are enforced.
- [ ] Source and related discussion links resolve to authorized destinations.
- [ ] Status, timeline and original source expand correctly.
- [ ] Editorial users can safely create and revise a forecast.
- [ ] Status changes have dates, reviewer evidence and revision history.
- [ ] Unauthorized users cannot modify editorial records.
- [ ] Desktop and mobile reference states pass visual and functional QA.

No forecast records or votes have been imported or created yet.
