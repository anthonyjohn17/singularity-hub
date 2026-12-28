# Project instructions

## Mission and scope
Develop Singularity Hub, a high-fidelity AI intelligence and temporal knowledge platform. Use the independent Singularity Hub branding throughout. Follow the [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) and [versioned specs](docs/). Forecast tracking is a first-class priority.

## Current phase
Configuration approved. Design intake and planning are authorized; do not scaffold application code, provision backend or deploy until explicit implementation go-ahead. Thereafter use a dedicated free-tier Supabase project, controlled Vercel staging and parallel cloud agents. Never enable billing or public publication without explicit approval.

## Workstream conventions
- Review the applicable specification and approved decision register before changing anything.
- Keep the knowledge model normalized and temporal; preserve claim provenance, sources, editorial interpretation, dates and revisions.
- Use only authorized non-brand assets and content, with rights, evidence provenance and checksum manifests. All user-facing branding is Singularity Hub. Do not misrepresent placeholders as completed modules.
- Confirm database project, inspect schema, version migrations and implement RLS before production data or user access.
- Use typed contracts, reusable UI components, and clear module boundaries. Avoid premature microservices.
- Keep secrets out of code, logs, documentation and commits. Use environment placeholders; do not commit runtime credentials.
- Create focused branches and small reviewable commits for implementation. Do not assume branch protection is enabled.
- Test each page/state at 390×844, 768×1024, 1024×768, 1440×900, and 1920×1080. Use screenshot baselines, visual differences, functional tests, accessibility and error-state checks.
- Record actual outcomes, failures, incomplete work and decisions; do not report functionality or visual parity without verification.
- Stay within the authorized private repository and controlled staging scope. Ask before paid resources, public publication, or sharing changes.

## Read first
- [Product audit](docs/01-product-audit.md)
- [Design and visual QA](docs/02-design-assets-visual-qa.md)
- [Architecture](docs/03-engineering-architecture.md)
- [Forecast tracker](docs/04-forecast-tracker.md)
- [Editorial intelligence](docs/05-editorial-agentic-intelligence.md)
- [Roadmap](docs/06-build-roadmap.md)
- [Infrastructure and decisions](docs/07-infrastructure-decisions.md)
- [Source brief and vision](docs/08-source-brief-and-vision.md)

