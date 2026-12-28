# Singularity Hub

An AI intelligence archive — a temporal knowledge base, editorial CMS, and forecast tracking platform.

**Status: Configuration approved; implementation awaiting final go-ahead.** No application code, database resources, deployment, or automated ingestion has been started.

## Project workspace

- [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) — living product specification, tasks, decisions, and architecture.
- [GitHub repository](https://github.com/anthonyjohn17/singularity-hub) — private source control, engineering documentation and future implementation.

The Notion project is the planning source of truth. The `docs/` directory contains dated Markdown snapshots of its eight core specifications for reproducibility and agent context. Changes are synchronized intentionally; no live Notion–GitHub sync is configured.

- [Figma Design HQ](https://www.figma.com/design/I4yoLkbaQsq5NTWHlGrBUh) — editable baseline and asset intake workspace; original captures pending.

## Product scope

- People, organizations, career histories and publications
- Ideas, research, interviews and timestamped chapters
- Model releases, technology timelines and daily intelligence
- Forecast tracking (priority), evidence, resolutions and real voting
- Library, global search and personalized collections
- Authenticated editorial CMS and evidence-grounded intelligence workflows
- Authorized reference fidelity, original asset preservation, and rigorous visual/functional QA

## Architecture target

Next.js, React, TypeScript, Tailwind CSS, PostgreSQL/Supabase, Zod, pgvector where appropriate, Playwright, GitHub and Vercel. This is the approved stack; no application has been installed.

## Specifications

- [01 · Product Audit & Functional Specification](docs/01-product-audit.md)
- [02 · Pixel-Perfect Design, Assets & Visual QA](docs/02-design-assets-visual-qa.md)
- [03 · Engineering Architecture & Supabase Data Model](docs/03-engineering-architecture.md)
- [04 · Forecast Tracker & Temporal Intelligence](docs/04-forecast-tracker.md)
- [05 · Content, Editorial CMS & Agentic Intelligence](docs/05-editorial-agentic-intelligence.md)
- [06 · One-Day Build Roadmap, Execution & QA](docs/06-build-roadmap.md)
- [07 · Infrastructure, Connectors, Budget & Decisions](docs/07-infrastructure-decisions.md)
- [08 · Source Brief, Project Evolution & Strategic Vision](docs/08-source-brief-and-vision.md)

## Getting started (planning stage)

1. Review the Notion HQ and versioned specifications.
2. Follow the approved configuration in [Infrastructure & decisions](docs/07-infrastructure-decisions.md).
3. Complete authorized screen/asset intake and five-viewport baselines in [Figma](https://www.figma.com/design/I4yoLkbaQsq5NTWHlGrBUh).
4. Scaffold the app only after explicit build authorization; configure credentials through environment variables or approved secret storage.
5. Follow the [build roadmap](docs/06-build-roadmap.md), [visual QA](docs/02-design-assets-visual-qa.md) and [agent instructions](AGENTS.md).

There are deliberately no install/build commands yet because app dependencies and code have not been initialized. No license is granted by this private planning repository; asset provenance and applicable licenses must be preserved.
