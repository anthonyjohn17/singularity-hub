# 08 · Source Brief, Project Evolution & Strategic Vision

> Planning snapshot from [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) on 2026-12-28. [Open source document](https://app.notion.com/p/4446d16635bc8194808ae54e1e11f165). Notion remains the living project reference. Only repository creation status has been reconciled in the infrastructure and roadmap snapshots; implementation is not started.

**Primary project intent and decision provenance · Core user directives preserved verbatim; surrounding material edited into specification style**

# Origin: Astra Vault as a precedent

Initial request:

> Lets build this exact site from scratch, pixel perfect. What does it take lets review

Astra Vault was reviewed as a structured AI prompt library and discovery engine. The observed catalog was 512 modes across seven categories. Core features included homepage, prompt search, category filters, featured prompt, mode cards, detail routes, one-click copying, ChatGPT launch integration, sharing and anonymous analytics. It did not require an LLM API for the basic data-driven library.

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

Astra Vault scope and prior permission are distinct from the Singularity Archive project; permission was independently confirmed for this reference.

# The transition to Singularity Archive

Original project request:

> Great. Let’s switch gears. I want to do the exact same thing. So build this exact same site from scratch, pixel perfect. Provide a thorough overview just like what we did above for what it takes to get this done. And let's review.

> [https://singularityarchive.io/](https://singularityarchive.io/)

> Be meticulous and thorough with everything

The initial product audit expanded the scope from a prompt catalog to an interconnected, temporal knowledge system. The reference public experiences were reviewed, and a comprehensive design, engineering, data, forecasting and editorial architecture was proposed.

# Primary build directive and authorization

The following text preserves the user-authored core requirements verbatim, including informal language because it is the original source of the specification:

> Yes, I have permission. 
> 
> I guess the audit looks great, but  a couple of things I want to emphasize are the pixel perfect expectation for the site and also the assets that are used in the original site. I want them to be downloaded and used in the site that we build so that the look and feel, everything has to be exactly the same. If you want reference, you can study the REA open source reverse engineering repo and understand the methodology that it uses to capture the legacy site in such a way that it's pixel perfect, the end result. Follow everything that was documented above so that nothing is missed. Be meticulous with everything and pay attention to detail. Take your time and spin out and build out the whole website in its whole complexity, all of the features and all of the pages that we identified, especially the forecast tracker. Use the recommended technical stack as identified and all of the additional infrastructure requirements. I have access to Supabase, so you can use Supabase as the backend for the database architecture. Take inventory of all my already connected tools first and let me know if there are some new connectors you require.
> 
> Follow everything that you laid out for pixel perfect reproduction of the entire site, including the content and data acquisition strategy and the agentic AI orchestration architecture plus the search experience and the personalization infrastructure, etc. Follow the development roadmap to the T. The timeline seems way too long. I'm trying to create this in a day. Let's take it a step at a time. Let's build the front end foundation and the knowledge exploration MVP if possible with the knowledge base and the editorial CMS. All of it in one go. Confirm that this is possible before you proceed. And ask me any clarifying questions that you need before we actually start the entire build that I would like to do using the cloud agents and the cloud browser. And if you'd like, I can have my Mac mini desktop is available to you so you can work on that as well.

# Consolidated project intent

- Pixel-perfect reproduction using the original authorized visual assets; not substitutes.
- Comprehensive route, state, content and interaction coverage.
- Forecast tracker as a first-class engineering priority.
- Recommended technical stack, Supabase backend, database architecture and editorial CMS.
- Content and data acquisition strategy, agentic AI orchestration, search and personalization.
- Cloud-first, coordinated agent engineering and cloud-browser verification; Mac mini optional.
- Attempt an intensive one-day build of the initial working foundation.
- Clarify configuration and confirm feasibility before starting.

# Comparative product architecture

| Dimension | Astra Vault | Singularity Archive |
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

**Astra Vault is primarily a tool for executing cognitive workflows. Singularity Archive is a platform for organizing and discovering intelligence.**

# Polymath OS — Intelligence Archive

The ambition is an interconnected ecosystem extending AI orchestration, Astra Vault, Signalα², intellectual research and a flagship AI product portfolio.

| Intelligence domain | Purpose |
| --- | --- |
| AI Intelligence | Models, companies, researchers and technological breakthroughs |
| Future Intelligence | Forecasts, technology trajectories and societal scenarios |
| Market Intelligence | Signalα², capital flows and macroeconomic implications |
| Knowledge Intelligence | Books, research, mental models and intellectual traditions |
| Agent Intelligence | AI systems, orchestration frameworks and automation |
| Personal Intelligence | Research collections, personalized feeds and synthesis |

```txt
Astra Vault                 Intelligence Archive
How to think and            What is happening
execute with AI             and why it matters
            \             /
        Personal Intelligence Orchestrator
        Knowledge retrieval · Research workflows
        Agent execution · Evidence verification
                 ↓
          Research · Decisions · Execution
```

Astra Vault would provide the reusable cognitive and agentic workflows. The Intelligence Archive would provide the structured, evolving knowledge those workflows operate on.

The intellectual principle underpinning the entire product is that knowledge must remain attributable, temporally coherent, and open to review. A statement is not equivalent to evidence; agreement is not equivalent to verification; interpretation must remain distinguishable from historical record. An intelligence system becomes more valuable when it connects sources and perspectives while preserving uncertainty and the provenance of each claim.

# Documentation and build authorization

The project documentation is the edited specification record of this conversation: project intent, live product observations, original technical proposals, visual fidelity requirements, content strategy, and the revised intensive implementation plan. Conversational AI framing and duplication were removed, with the substantive original prose, tables, and code retained where possible. The project remains in pre-build planning until configuration and execution approval.
