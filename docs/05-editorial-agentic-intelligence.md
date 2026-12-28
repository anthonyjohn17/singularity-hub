# 05 · Content, Editorial CMS & Agentic Intelligence

> Planning snapshot from [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) on 2026-12-28. [Open source document](https://app.notion.com/p/4446d16635bc81eca79ad73d1b7754ef). Notion remains the living project reference. Only repository creation status has been reconciled in the infrastructure and roadmap snapshots; implementation is not started.

**Data acquisition and orchestration specification · Proposed**

# Content and data acquisition strategy

This will be more time-consuming than building the frontend. The site contains hundreds of curated records, and that corpus is an asset in its own right.

For the authorized recreation, collect the original, legitimately accessible reference records and assets within the confirmed permissions. For an independently developed or expanded corpus, build from attributable sources.

| Source category | Acquisition strategy |
| --- | --- |
| Research literature | arXiv, OpenAlex, DOI records |
| Company announcements | Official blogs, release notes and research publications |
| Interviews | Publisher videos and authorized transcripts |
| Social statements | Permitted APIs, public references and embeds |
| Books | Bibliographic and publisher metadata |
| Organization histories | Official bios and dated announcements |
| Policy developments | Government and institutional publications |
| Forecasts | Dated and directly attributable public statements |

Reference site's methodology: [Sources & method](https://singularityarchive.io/#Method). The site identifies AI-assisted editorial summaries, source references, timestamped interview chapters, metadata from publishers, OpenAlex and arXiv, and a verification proposal. The site states that it does not republish full transcripts. It reports that the future MCP feed is currently off and that independent model checks and human sign-offs are not claimed for its initial signature idea source check. These are statements from the reference, not independent verification of its operations.

# Agentic AI orchestration architecture

Rather than manually maintaining a static archive, architect an intelligent editorial operating system.

```txt
External intelligence sources
         ↓
Intelligence Orchestrator
(scheduling, state, task routing, quality control)
         ↓
Discovery Agent        — detect new sources
Extraction Agent       — identify claims and entities
Research Agent         — investigate contextual evidence
Knowledge Agent        — resolve relationships
Verification Agent     — evaluate evidence and contradictions
Editorial Agent        — draft original summaries
         ↓
Human editorial approval
(resolve uncertainties, check sources, approve publication)
         ↓
Verified Knowledge Repository
         ↓
Web archive | Daily brief | MCP / API
```

The reference site's methodology describes a prospective multi-model verification workflow using Gemini and Perplexity, followed by human review before claims can enter a future MCP feed. The site states that this feed is currently off.

Verification must be a foundational architecture principle from the beginning.

# Editorial quality controls

- Explicit source attribution.
- Persistent claim identifiers.
- Exact publication dates.
- Distinction between quotes and paraphrases.
- Duplicate detection.
- Conflicting evidence detection.
- Historical affiliation verification.
- Human approval for consequential claims.
- Version history.
- Correction handling.
- Provenance-aware retrieval.

Different models agreeing with one another should never, by itself, constitute verification.

# CMS functional requirements

The authenticated editorial CMS provides a working entry point for authorized editors to create and update people, organizations, sources, ideas, episodes, chapters, releases, predictions and daily editions. It must support draft/review/published statuses, evidence links, source and rights provenance, corrections, revisions and visibility controls. Administrative actions must be audited.

Suggested editorial flow: collected → normalized → enriched → evidence checked → human review → approved → published → correction/revision when warranted.

# Search and AI research

Initial keyword search across person and organization names, titles, topic headings, metadata and authorized text. Semantic retrieval and relationship-aware ranking as data and embeddings become available.

Research query example: How have leading AI researchers changed their views on AGI timelines?

Result format: source-linked dated statements, comparison, contradictions, assumptions and unresolved questions. A research result must not masquerade as the original historical record.

# Persistent personal workspace

- Save ideas, books, research and interviews.
- Organize content into collections.
- Follow researchers, companies and topics.
- Receive relevant notifications.
- Resume research across devices.
- Track new activity since the last visit.
- Export curated intelligence.
- Create custom research briefs.

# Community infrastructure

- Forecast voting and reader-submitted predictions.
- Person nominations and thought-provoking reactions.
- Discussion participation and content corrections.
- Collection sharing.
- Moderation and abuse prevention.

Creator Studio is an observed destination but its authenticated capabilities were not verified. Proposed extension: research report builder, curated intelligence collections, source citation manager, editorial drafting tools, shareable research pages, newsletter compilation and Markdown/JSON/PDF export.

# Day-one data and intelligence deliverables

- [ ] Source registry and import manifest.
- [ ] Structured seed records with attribution and provenance.
- [ ] Normalized entity relationships and chronology.
- [ ] CMS authenticated administration.
- [ ] Initial ingestion and validation workflow.
- [ ] Keyword search and semantic-search foundation.
- [ ] Interfaces for discovery/extraction/research/verification agents.
- [ ] Human-review queue before publication.
- [ ] Saved items, follows and read-state persistence foundations.

Production-scale automated ingestion, independent model verification, robust community moderation and notification delivery must not be labeled production-ready until validated.
