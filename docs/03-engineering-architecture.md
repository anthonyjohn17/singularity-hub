# 03 · Engineering Architecture & Supabase Data Model

> Planning snapshot from [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) on 2026-12-28. [Open source document](https://app.notion.com/p/4446d16635bc8170a0c9ccd8c94e2c5c). Notion remains the living project reference. Only repository creation status has been reconciled in the infrastructure and roadmap snapshots; implementation is not started.

**Technical proposal · Next.js + Supabase · Architecture recommendations, not verified reference internals**

# Knowledge architecture

Astra Vault is predominantly a document catalog. Singularity Archive is an **interconnected, temporal knowledge system.** Instead of duplicating information across different pages, maintain normalized entities and their relationships.

```txt
Person
  ├── held Role at Organization
  ├── authored Publication
  ├── appeared in Interview
  ├── expressed Idea
  ├── made Forecast
  └── participated in Discussion

Idea
  ├── originates from Source
  ├── concerns Topic
  ├── relates to Idea
  ├── supports Claim
  └── conflicts with Claim

Forecast
  ├── made by Person
  ├── documented in Source
  ├── concerns Topic
  ├── has Resolution Criteria
  └── evaluated against Evidence
```

The same record can appear intelligently in a person's profile, daily feed, research library, company history, topic page and timeline.

# Recommended technical stack

| Technology | Role |
| --- | --- |
| Next.js + React | Application framework, rendering and routing |
| TypeScript | Type safety and domain modeling |
| Tailwind CSS | Responsive styling and design system |
| PostgreSQL / Supabase | Relational knowledge store, authentication and permissions |
| pgvector | Semantic search and related-content retrieval |
| Zod | Structured data and ingestion validation |
| Playwright | Visual regression and functional testing |
| GitHub | Source control and continuous integration |
| Vercel | Deployment, preview environments and delivery |

| Requirement | Recommended approach |
| --- | --- |
| Editorial administration | Custom CMS or Payload CMS |
| Scheduled ingestion | [Trigger.dev](http://Trigger.dev), Inngest or scheduled workers |
| Email distribution | Resend |
| Analytics | Privacy-conscious first-party analytics or Plausible |
| Asset storage | Supabase Storage or object storage |
| Error monitoring | Sentry |
| AI orchestration | Python/FastAPI or TypeScript worker services |
| Advanced workflows | LangGraph, where stateful orchestration is warranted |
| MCP | Read-only research and knowledge access layer |
| Payments and support | Stripe |
| Search at larger scale | Typesense or Meilisearch, if necessary |

The first production version should remain relatively lean: Next.js, PostgreSQL, authentication, a search layer, an administration interface and a deployment pipeline. Avoid introducing every service immediately or prematurely creating a microservices architecture.

# Proposed database architecture

The database should be relational by default, with graph-like relationships modeled using association tables.

| Domain | Core tables |
| --- | --- |
| Identity | people, organizations, aliases |
| Employment history | roles, affiliations, role\_evidence |
| Content | sources, works, publications, books |
| Media | episodes, chapters, speakers |
| Ideas | ideas, topics, idea\_relationships |
| Evidence | claims, citations, evidence\_records |
| Forecasting | forecasts, resolution\_criteria, forecast\_reviews |
| Technology | models, releases, technology\_events |
| Editorial | daily\_editions, editorial\_reviews, revisions |
| Community | votes, discussions, nominations, reports |
| Personalization | profiles, follows, saved\_items, collections |
| Notifications | notifications, read\_states, subscriptions |
| Operations | ingestion\_jobs, audit\_logs, source\_registry |

## Example typed entity

```ts
interface Forecast {
  id: string;
  personId: string;
  sourceId: string;

  originalStatement?: string;
  editorialSummary: string;

  statedAt: string;
  targetDate?: string;

  conditions: string[];
  resolutionCriteria?: string;

  status:
    | "pending"
    | "under_review"
    | "fulfilled"
    | "partial"
    | "not_fulfilled"
    | "revised"
    | "unresolvable";

  evidenceIds: string[];
  reviewedAt?: string;
  version: number;
}
```

The critical design principle is to separate what a source originally stated from what the archive interprets, infers or concludes.

# Proposed repository

```txt
ai-intelligence-archive/
│
├── apps/
│   └── web/
│       ├── app/
│       │   ├── page.tsx
│       │   ├── people/
│       │   │   └── [slug]/
│       │   ├── companies/
│       │   ├── ideas/
│       │   ├── interviews/
│       │   ├── forecasts/
│       │   ├── library/
│       │   ├── research/
│       │   ├── timeline/
│       │   ├── releases/
│       │   ├── discussions/
│       │   ├── catch-up/
│       │   ├── collections/
│       │   ├── saved/
│       │   ├── account/
│       │   ├── studio/
│       │   └── api/
│       └── public/
│
├── packages/
│   ├── design-system/
│   ├── domain/
│   ├── database/
│   ├── search/
│   ├── editorial/
│   └── shared/
│
├── workers/
│   ├── ingestion/
│   ├── enrichment/
│   ├── verification/
│   └── notifications/
│
├── supabase/
│   ├── migrations/
│   └── seed/
│
├── tests/
│   ├── visual/
│   ├── integration/
│   └── end-to-end/
│
├── docs/
├── .github/workflows/
└── README.md
```

This is the scalable target architecture. Begin with a simpler single Next.js repository and progressively extract packages and workers as the product grows.

# Authentication and personalization

- Persistent user-specific state for saved entries, collections, follows, read states, votes and notifications.
- Database-level access controls (row-level security), server-side validation, rate limiting, moderation and protection against vote manipulation.
- Secure environment variables; no runtime credentials or secrets in version control.
- Editorial roles for adding, revising, validating and publishing records.
- Versioned migrations, seed data and explicit separation between public content and private user data.

# Search and research engine

Basic search discovers people, organizations, ideas, interview chapters, research papers, predictions, releases and topics.

Hybrid retrieval: keyword retrieval for names, titles, dates and identifiers; semantic retrieval for conceptual similarity and meaning; temporal and relationship-aware ranking; evidence-grounded research result with original sources, dated statements, comparisons, contradictions and unresolved questions.

Initially, PostgreSQL full-text search plus pgvector should be sufficient. Dedicated search infrastructure can follow if the corpus expands materially.

# GitHub and deployment

Establish a standalone repository from day one, protected production branch, feature branches, automated pull-request checks, preview deployments, database migration versioning, visual regression tests, architecture documentation, changelog and issue-based development roadmap.

| Environment | Purpose |
| --- | --- |
| GitHub Pages | Static showcase, design documentation and interactive frontend demonstration |
| Vercel + Supabase | Full production application with authentication, server logic and persistent data |

GitHub Pages cannot by itself provide the full server-side functionality of the proposed production platform. Initial recommendation: private source repository and controlled Vercel review environment; awaiting confirmation.
