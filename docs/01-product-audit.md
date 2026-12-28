# 01 · Product Audit & Functional Specification

> Planning snapshot from [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) on 2026-12-28. [Open source document](https://app.notion.com/p/4446d16635bc8115a2f5ea9b141ac9a9). Notion remains the living project reference. Only repository creation status has been reconciled in the infrastructure and roadmap snapshots; implementation is not started.

**Reference:** [singularityarchive.io](https://singularityarchive.io/) · **Audit date:** December 28, 2026 · **Status:** Initial public experience reviewed; implementation pending.

# Product thesis

This is a much more sophisticated product than Astra Vault. It is an **AI intelligence platform, temporal knowledge base, editorial publication and research discovery engine.** Its apparent simplicity is deceptive. The frontend is relatively minimalist, but the underlying information architecture is extensive.

The platform revolves around six fundamental questions:

- **Who** is shaping the future of AI?
- **What** are they thinking, saying and building?
- **When** did their positions and predictions originate?
- **Where** is the original evidence?
- **How** do their perspectives relate to or contradict one another?
- **Which** predictions eventually become reality?

| Product category | Purpose |
| --- | --- |
| Digital encyclopedia | Profiles, biographies and intellectual histories |
| Intelligence terminal | Latest developments across the AI ecosystem |
| Research library | Papers, essays, books and original sources |
| Media discovery platform | Interviews, talks and timestamped chapters |
| Forecasting platform | Predictions, voting and outcome tracking |
| Knowledge graph | Relationships between people, ideas and organizations |
| Editorial publication | Curated daily intelligence and analysis |
| Personal knowledge manager | Saved items, collections, follows and notifications |

# Observed catalog

| Collection | Count |
| --- | --- |
| People | 231 |
| Featured people | 126 |
| Ideas | 219 |
| Signature ideas | 18 |
| Videos | 212 |
| Library items | 631 |
| Forecasts | 36 |
| Releases | 51 |
| Books | 12 |

Counts displayed by the reference website during the review on December 28, 2026. The collections overlap, and some homepage and directory counts differ. Homepage library count was 588 sources; library view displayed 631 items. Do not sum the collections or assume they represent unique entities.

# Information architecture

The navigation is thoughtfully structured. The primary header exposes a few high-priority destinations, while an expanded menu reveals the broader ecosystem.

| Primary navigation | Explore | Community | Personal workspace |
| --- | --- | --- | --- |
| Home | Forecasts | Collections | Catch up |
| People | Companies | Discussions | Saved items |
| Ideas | Library | On X | Creator Studio |
| Interviews | Timeline | Lines | Notifications |
| Releases | Research | Nominations | Account |
|  | Notes | Feedback | Support |
|  |  | Method | Contact |

There are well over 20 distinct product experiences, before counting individual profiles, articles, videos, books, predictions and other dynamically generated detail pages. Reusable page templates and an interconnected data layer are required, not hundreds of individually hand-coded pages.

# Homepage

The homepage functions as an institutional editorial front page rather than a marketing landing page.

| Section | Purpose |
| --- | --- |
| Global header | Brand, primary navigation, expanded menu and subscription |
| Hero | Communicates the archive's purpose |
| Search | Unified discovery across the archive |
| Featured personalities | Direct access to influential AI leaders |
| Today in AI | Daily editorial selection |
| Ideas | Highlights important concepts |
| People | Entry point to the directory |
| Library | Featured reading and source discovery |
| Quick navigation | Access to timelines, discussions and recent activity |
| Featured forecast | Interactive prediction with voting |
| Reader nominations | Crowdsourced requests for additional coverage |
| Releases | Chronological product and model announcements |
| Newsletter | Subscriber acquisition |
| Feedback | Corrections and improvement suggestions |
| Footer | Account, legal, methodology and privacy |

# Core application modules

## People — the central entity system

[People directory](https://singularityarchive.io/#People). It is the backbone of the platform. Featured personalities include Jensen Huang, Elon Musk, Dario Amodei, Sam Altman, Demis Hassabis and Andrej Karpathy.

Each person is much more than a biographical record. The individual profile acts as a **living intellectual dossier** containing:

- Biographical information.
- Portrait and social profiles.
- Current and former affiliations.
- Historical career timeline.
- Major intellectual positions.
- Publications and research papers.
- Interviews and video excerpts.
- Signature ideas.
- Anchored predictions.
- Editorial comparisons with other individuals.
- Recent social media statements.
- Follow and notification functionality.
- Correction submissions.

A person's organizational affiliation must be stored as a time-dependent relationship. An interview published in 2023 might display a different company affiliation than a statement made in 2026. A current company overwrite must not inadvertently rewrite the historical record.

Observed profile sections: Overview, Works, Discussions, Ideas, Predictions, Interviews, Writing & news, X posts. The directory contains Featured, All people and Limited coverage filters, as well as People, Discussions, Departures & moves and Companies.

## Ideas — intellectual knowledge graph

[Ideas](https://singularityarchive.io/#Ideas) combines short editorial summaries, major concepts, sourced explanations and comparative intellectual analysis.

Four discovery modes: Latest ideas, Most thought-provoking, Signature ideas, and Topics.

The signature ideas are particularly interesting because they are effectively interactive mini-publications. Representative conceptual AI infrastructure stack: energy → semiconductors → infrastructure → models → applications.

A detailed idea page can contain:

- The originating person, publication date and original source.
- Attributed excerpts and illustrative diagrams.
- Interactive explanatory components.
- Supporting evidence.
- Counterarguments or alternative perspectives.
- Editorial interpretation and verification status.
- Related ideas.
- Saving and sharing.
- AI research brief generation.

Observed interactive example: Jensen Huang's AI infrastructure stack, with layer-selection controls, primary essay passages, evidence, archive analysis, source-check status and related navigation.

## Interviews — structured media intelligence

[Interviews](https://singularityarchive.io/#Listen) contains more than a video gallery. Core capabilities include:

- Featured interviews.
- List and gallery views.
- Person-based and year-based filtering.
- Search and chronological sorting.
- Embedded publisher video players.
- Individual episode pages.
- Timestamped chapters.
- Related interviews.
- Saved episodes.
- Source and correction links.

The observed featured episode presented 11 chapters. Proposed ingestion: discover newly published interviews through permitted sources; collect video and publisher metadata; obtain available, authorized transcripts or chapter markers; identify speakers and organizations; generate original summaries and chapter descriptions; extract significant ideas and forecasts; associate each claim with its timestamp; route material through editorial verification; publish approved records into the archive.

Full videos and transcripts should remain with their original publishers unless appropriate reuse rights exist.

## Forecast tracker

[Forecast tracker](https://singularityarchive.io/#Forecasts). Dedicated specification in the Forecast Tracker & Temporal Intelligence document.

## Companies and releases

This module tracks organizations building the AI ecosystem: OpenAI, Anthropic, Google DeepMind, NVIDIA, Microsoft, Meta, xAI, Mistral AI and Hugging Face are representative entities.

Company profiles should connect to founders and executives, researchers, current and former employees, organizational milestones, models and product releases, publications and research, announcements, technology benchmarks, strategic partnerships, predictions and executive statements.

Release types: foundation model, product update, API release, research breakthrough, infrastructure advancement, new feature, open-source publication, pricing or availability change.

A release system can connect technological developments with competitive positioning, market implications and macroeconomic consequences; this is also relevant to Signalα².

## Library and research system

[Library](https://singularityarchive.io/#Library) combines a bibliographic repository and curated bookshelf: research papers, interviews, books, essays, blog posts, lectures, keynotes, company announcements and institutional reports.

Filters: people, formats, publication years and sorting. The site's methodology identifies OpenAlex, arXiv and publisher feeds as bibliographic sources.

Proposed extensions: DOI-based deduplication, author disambiguation, publication version history, research topic classification, citation and reference relationships, semantic paper search, research collections, citation exports, Markdown and JSON exports, source credibility indicators.

## Discussions and comparative intelligence

Instead of studying one person's opinions in isolation, the application brings multiple perspectives together around shared questions.

Representative question: How will advanced AI transform human labor?

- Automation: AI substitutes for existing tasks.
- Augmentation: AI amplifies human capabilities.
- Transformation: AI changes the nature of work itself.

Comparative analysis: areas of agreement; fundamental disagreements; underlying assumptions; supporting evidence; unresolved questions; changes in perspective over time.

Explicitly distinguish a real documented conversation, an editorial comparison of separate statements, an inferred relationship between ideas, an actual contradiction and a change in position over time.

This preserves intellectual integrity and prevents AI-generated synthesis from being mistaken for historical fact.

## Catch-up, personalization and community

Observed [Catch up](https://singularityarchive.io/#CatchUp): dated feed, all/latest/following/interviews/social/writing/ideas/forecasts/releases/community filters, mark-all-caught-up affordance, notification and follow management. The reference states that account state syncs across devices and forecast alerts are separately unread.

Personal workspace: save ideas, books, research and interviews; organize content into collections; follow researchers, companies and topics; receive relevant notifications; resume research across devices; track new activity since the last visit; export curated intelligence; create custom research briefs.

Community: forecast voting, reader-submitted predictions, person nominations, thought-provoking reactions, discussion participation, content corrections, collection sharing, moderation and abuse prevention.

Creator Studio is an exposed destination, but its authenticated capabilities have not been verified. Proposed version: research report builder, curated intelligence collections, citation manager, editorial drafting tools, shareable research pages, newsletter compilation, Markdown/JSON/PDF export.

Production requires authentication, database-level access controls, rate limiting, moderation, notification delivery and protection against vote manipulation.

# Audit limitation

Initial live product and visual review completed for major public-facing experiences. Authenticated features, exact CSS properties, original backend and five-viewport screenshot audit have not been fully verified. The proposed implementation is not a claim about the source website's internal technology. No application has been created.

# Product vision beyond the reference

The archive is a platform for organizing and discovering intelligence. An eventual Polymath OS — Intelligence Archive could combine AI intelligence, future intelligence, market intelligence, knowledge intelligence, agent intelligence and personal intelligence.

Astra Vault would provide the reusable cognitive and agentic workflows. The Intelligence Archive would provide the structured, evolving knowledge those workflows operate on. That combination is considerably more valuable than either project independently.
