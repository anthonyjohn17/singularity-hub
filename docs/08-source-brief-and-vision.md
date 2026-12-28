# 08 · Source Brief, Project Evolution & Strategic Vision

> Planning snapshot from [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) on 2026-12-28. [Open source document](https://app.notion.com/p/4446d16635bc8194808ae54e1e11f165). Notion remains the living project reference. Branding and configuration approvals are reconciled as of December 28, 2026; implementation has not started.

**Primary project intent and decision record · Standalone specification, with approved brand and configuration**

# Origin: SingularityPrompts as a precedent

Initial request:

> Lets build this exact site from scratch, pixel perfect. What does it take lets review

SingularityPrompts was reviewed as a structured AI prompt library and discovery engine. The observed catalog was 512 modes across seven categories. Core features included homepage, prompt search, category filters, featured prompt, mode cards, detail routes, one-click copying, ChatGPT launch integration, sharing and anonymous analytics. It did not require an LLM API for the basic data-driven library.

Recommended initial stack: Next.js, TypeScript, Tailwind CSS, Fuse.js, static JSON or Markdown, GitHub and Vercel; Supabase becomes valuable for persistent accounts, private libraries, collaborative workspaces and dynamic content management.

Proposed Astra evolution: searchable prompt library → model-specific prompt optimization → prompt customization, favorites and collections → prompt chaining → agent orchestration and tool integration → evaluation, benchmarking and version control → personal and enterprise AI orchestration platform.

Proposed structured prompt schema:

```ts
interface AIMode {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  tags: string[];

  role: string;
  objective: string;
  contextRequirements: string[];
  workflow: string[];
  constraints: string[];
  outputFormat: string;
  verificationCriteria: string[];

  supportedModels: string[];
  version: string;
  updatedAt: string;
}
```

An original prompt compiler could transform this structure into Markdown, XML, JSON or natural-language instructions optimized for different models.

SingularityPrompts and Singularity Hub are separate projects with distinct product goals and implementations.

# Singularity Hub — project direction

Singularity Hub is an interconnected, temporal AI intelligence and knowledge platform. Its scope combines editorial discovery, forecasts, people, companies, ideas, interviews, releases, research, and structured relationships. The project targets pixel-perfect alignment to approved visual baselines, using authorized original non-brand assets, accessible content, a new Supabase database and a real authenticated editorial CMS.

## Primary requirements

- Meticulous route, screen, responsive state and interaction coverage, with evidence-driven asset acquisition and pixel-level QA.
- Full-width and narrow-screen consistency, verified typography, layout and original authorized assets rather than approximations.
- Forecast tracker as a first-class priority, plus search, personalization, knowledge exploration and agentic editorial orchestration.
- Cloud-first parallel development and integrated cloud-browser QA; optional Mac mini support.
- One intensive day for a working frontend, knowledge exploration MVP, knowledge base, forecast tracker and editorial CMS; validate scope and report limitations honestly.

# Consolidated project intent

- Pixel-perfect visual baseline fidelity using authorized original non-brand visual assets; no fabricated substitutes.
- Comprehensive route, state, content and interaction coverage.
- Forecast tracker as a first-class engineering priority.
- Recommended technical stack, Supabase backend, database architecture and editorial CMS.
- Content and data acquisition strategy, agentic AI orchestration, search and personalization.
- Cloud-first, coordinated agent engineering and cloud-browser verification; Mac mini optional.
- Attempt an intensive one-day build of the initial working foundation.
- Clarify configuration and confirm feasibility before starting.

# Comparative product architecture

| Dimension | SingularityPrompts | Singularity Hub |
| --- | --- | --- |
| Core asset | Prompt catalog | Editorial knowledge graph |
| Frontend complexity | Moderate | High |
| Database complexity | Low–moderate | High |
| Content relationships | Relatively simple | Extensive |
| Dynamic updates | Optional | Central |
| Authentication | Optional | Important |
| Community | Limited | Extensive |
| AI integration | Prompt execution | Research and editorial orchestration |
| Editorial requirements | Prompt quality | Provenance and evidence verification |
| Long-term opportunity | AI workflow toolkit | Intelligence infrastructure |

**SingularityPrompts is primarily a tool for executing cognitive workflows. Singularity Hub is a platform for organizing and discovering intelligence.**

# Polymath OS — Singularity Hub

The ambition is an interconnected ecosystem extending AI orchestration, SingularityPrompts, Signalα², intellectual research and a flagship AI product portfolio.

| Intelligence domain | Purpose |
| --- | --- |
| AI Intelligence | Models, companies, researchers and technological breakthroughs |
| Future Intelligence | Forecasts, technology trajectories and societal scenarios |
| Market Intelligence | Signalα², capital flows and macroeconomic implications |
| Knowledge Intelligence | Books, research, mental models and intellectual traditions |
| Agent Intelligence | AI systems, orchestration frameworks and automation |
| Personal Intelligence | Research collections, personalized feeds and synthesis |

```txt
SingularityPrompts                 Singularity Hub
How to think and            What is happening
execute with AI             and why it matters
            \             /
        Personal Intelligence Orchestrator
        Knowledge retrieval · Research workflows
        Agent execution · Evidence verification
                 ↓
          Research · Decisions · Execution
```

SingularityPrompts would provide the reusable cognitive and agentic workflows. Singularity Hub would provide the structured, evolving knowledge those workflows operate on.

The intellectual principle underpinning the entire product is that knowledge must remain attributable, temporally coherent, and open to review. A statement is not equivalent to evidence; agreement is not equivalent to verification; interpretation must remain distinguishable from historical record. An intelligence system becomes more valuable when it connects sources and perspectives while preserving uncertainty and the provenance of each claim.

# Documentation and build authorization

The project documentation serves as a standalone specification of Singularity Hub, preserving substantive product requirements, architecture, visual fidelity, content strategy and the intensive implementation plan. Configuration is approved; implementation is awaiting final go-ahead.
