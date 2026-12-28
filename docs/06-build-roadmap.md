# 06 · One-Day Build Roadmap, Execution & QA

> Planning snapshot from [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) on 2026-12-28. [Open source document](https://app.notion.com/p/4446d16635bc81e28b21cc0270225767). Notion remains the living project reference. Branding and configuration approvals are reconciled as of December 28, 2026; implementation has not started.

**Execution plan · Day-one ambition, not a guaranteed completion timeline**

# Delivery philosophy

It is realistic to target a working, database-backed MVP with extensive visual fidelity in one day, provided access to original assets and content, prompt backend provisioning and coordination across parallel cloud-agent workstreams.

Three distinctions:

- **Pixel-perfect fidelity:** A non-negotiable quality target, verified against the live reference rather than judged impressionistically.
- **Day-one functional completeness:** The frontend foundation, knowledge exploration, forecast tracker, database architecture and editorial CMS.
- **Production maturity:** Fully operational continuous ingestion, large-scale verification, community moderation and other advanced systems. Establish foundations on day one, but do not declare production-ready until tested.

# Original roadmap

| Phase | Scope | Preliminary effort |
| --- | --- | --- |
| 01 Visual baseline audit and product specification | Page inventory, responsive states, feature requirements, asset permissions and acceptance criteria | 2–3 days |
| 02 Frontend foundation | Repository, design system, routing, reusable layouts and core homepage | 3–5 days |
| 03 Knowledge exploration MVP | People, ideas, interviews, companies, library, forecasts and releases | 1–2 weeks |
| 04 Knowledge database and editorial CMS | Normalized schema, relationships, search, ingestion interfaces and editorial administration | 1–2 weeks |
| 05 Personalization and community | Authentication, collections, follows, voting, notifications and moderation | 1–2 weeks |
| 06 AI intelligence orchestration | Discovery, extraction, enrichment, verification and publication pipelines | 2–4 weeks |
| 07 Production QA and launch | Visual regression, security, accessibility, performance and deployment | 3–7 days |

Initial solo-development estimates with AI-assisted engineering, not guarantees: homepage prototype 1–3 days; multi-page frontend prototype 1–2 weeks; functional database-backed MVP 3–6 weeks; production-quality platform 6–12 weeks; advanced agentic research platform 3–6 months of iterative development. The editorial corpus can be developed concurrently but requires ongoing maintenance and review.

# Revised intensive parallel schedule

| Interval | Workstream |
| --- | --- |
| Hour 0–1 | Discovery and foundation |
| Hour 1–3 | Visual capture and asset inventory |
| Hour 1–5 | Frontend page templates |
| Hour 1–5 | Supabase and database foundation |
| Hour 2–6 | Content ingestion and normalization |
| Hour 4–7 | Forecast tracker and core interactions |
| Hour 4–7 | Editorial CMS and search |
| Hour 6–9 | Integration and responsive QA |
| Hour 8–12 | Regression fixes and deployment |

Targeted parallel schedule contingent on asset access, connector permissions, build compatibility and test results. The goal is to compress elapsed time through parallelism without sacrificing quality requirements.

# Four coordinated workstreams

**Lead Architect & Orchestrator:** requirements, architecture, integration and quality control.

| Workstream | Deliverables |
| --- | --- |
| Reference intelligence | Route inventory; asset collection; screenshot capture; interaction specification |
| Frontend engineering | Design system; responsive templates; navigation; interactive components |
| Backend engineering | Supabase schema; row-level security; authentication; CMS and persistence |
| Content & intelligence | Corpus ingestion; knowledge relationships; forecast data; search and AI architecture |

Integration: shared specifications, typed interfaces, branch conventions, integrated build, visual QA, functional QA, GitHub and Vercel staging deployment.

# Day-one scope and definition of done

| Module | Target |
| --- | --- |
| Global design system | Complete |
| Homepage | Fully implemented and visually tested |
| Navigation and menus | Functional across viewports |
| People directory | Functional |
| Individual person profiles | Functional, data-driven |
| Career timelines | Functional |
| Ideas directory | Functional |
| Signature idea pages | Implemented from available content |
| Interview directory | Functional |
| Episode chapters and playback links | Functional |
| Forecast tracker | High-priority implementation |
| Forecast details and lifecycle | Functional |
| Library and bookshelves | Functional |
| Companies and releases | Functional |
| Research and technology timelines | Working initial version |
| Global search | Functional |
| Supabase data model | Implemented |
| Editorial CMS | Working authenticated administration interface |
| Authentication | Initial implementation |
| Saved items and follows | Initial persistence |
| Discussions and community | Core interface and data foundations |
| Automated ingestion | Initial pipeline |
| AI orchestration | Interfaces, worker architecture and initial workflow |
| Notifications and subscriptions | Foundations; advanced delivery may follow |
| Visual regression | Automated and manually reviewed |
| GitHub and Vercel | Repository and staging deployment |

Anything incomplete at the end of the day should be identified explicitly. No nonfunctional buttons or placeholder dashboards presented as completed functionality.

# Actionable build checklist

This is the project's initial execution checklist. It is not a claim that tasks have been completed unless checked.

## Gate 0 — approval and dependencies

- [x] Establish design reproduction permission.
- [x] Complete preliminary reference audit.
- [x] Verify core connector access.
- [x] Configuration approved: private GitHub, dedicated Supabase, controlled Vercel staging, authorized assets/content, free tiers, parallel agents and browser QA.
- [ ] Optional: confirm exact REA repository to accelerate evidence-driven capture.
- [ ] Obtain source/assets/data export if available.

## Gate 1 — reference baselines

- [ ] Capture complete route and interaction inventory.
- [ ] Record all five viewport reference screenshots.
- [ ] Extract computed design tokens, assets and visual states.
- [ ] Build manifest with source, rights, checksums and coverage.

## Gate 2 — engineering foundation

- [x] Create private GitHub repository.
- [x] Initialize [Figma design workspace](https://www.figma.com/design/I4yoLkbaQsq5NTWHlGrBUh) and screen/asset intake matrix; actual capture pending.
- [ ] Finalize and enforce branch strategy.
- [ ] Scaffold Next.js, TypeScript and styling.
- [ ] Create reusable layouts, components and routes.
- [ ] Provision dedicated Supabase project at build start after free-tier availability is verified.
- [ ] Apply normalized schema, migrations, RLS and authentication.
- [ ] Define typed contracts and seed data.

## Gate 3 — knowledge exploration

- [ ] Implement homepage and global navigation.
- [ ] Implement people, profiles, career timelines and companies.
- [ ] Implement ideas, signature ideas and discussions.
- [ ] Implement interviews, episodes and chapter links.
- [ ] Implement library, research, releases and timeline.
- [ ] Implement global search and filtering.
- [ ] Implement priority forecast tracker and real votes.

## Gate 4 — editorial and intelligence

- [ ] Build authenticated editorial CMS.
- [ ] Ingest authorized, attributable corpus.
- [ ] Establish provenance, revision and human-review controls.
- [ ] Establish saved items, follows and notifications foundations.
- [ ] Establish agent interfaces and initial ingestion/verification workflow.

## Gate 5 — verification and delivery

- [ ] Run build, type checks and unit/integration tests.
- [ ] Run end-to-end interactions and auth/permissions tests.
- [ ] Perform five-viewport visual regression comparisons.
- [ ] Resolve meaningful discrepancies and retest.
- [ ] Review accessibility, loading, errors and mobile states.
- [ ] Deploy controlled Vercel staging environment.
- [ ] Document limitations and final acceptance review.

# Delivery principle

Begin with a Next.js frontend using structured seed data while architecting database and editorial systems in parallel with developmental milestones. Establish a coherent foundation, complete the most important user journeys, validate the experience and progressively deepen the platform. Forecast tracker has explicit high priority.

The project has not yet entered Gate 1 implementation.
