# 07 · Infrastructure, Connectors, Budget & Decisions

> Planning snapshot from [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) on 2026-12-28. [Open source document](https://app.notion.com/p/4446d16635bc81428f38fbad670cb29c). Notion remains the living project reference. Branding and configuration approvals are reconciled as of December 28, 2026; implementation has not started.

**Preflight snapshot · December 28, 2026 · Private source repository created; no other infrastructure provisioned or costs incurred**

# Verified core connections

| Tool | State | Finding |
| --- | --- | --- |
| GitHub | Verified | Authenticated as anthonyjohn17; connector installation confirmed |
| Supabase | Verified | Organization JA accessible; existing jhan-core project INACTIVE |
| Vercel | Verified | JA's projects team under Hobby plan; existing nextjs-ai-chatbot project |
| Firecrawl | Verified | 1,025 remaining credits at preflight, plan credits 1,000 |
| Cloud browser | Verified | Verified for public UI inspection and visual QA |
| Remote Desktop Commander | Offline | Two registered devices currently offline |

The foundational infrastructure is already accessible. No additional connectors are essential for starting the day-one MVP. Credentials and account state can change; verify again before provisioning or deployment.

# Additional tools available

Capabilities identified but not every authentication connection independently tested:

| Tool | Intended use |
| --- | --- |
| Exa | Semantic web research and source discovery |
| Tavily | Supplementary research and evidence gathering |
| Firecrawl | Site mapping, scraping and content inventory |
| Figma | Design workspace created; editable screen-capture intake and asset inventory |
| MagicPath | UI exploration, if needed |
| OpenAI Platform | Model integration setup |
| Notion | Project documentation |
| Google Drive | Supporting documentation |
| Automations | Recurring intelligence and maintenance tasks |
| Stripe | Future subscription or support functionality |
| Cloud development environment | Next.js implementation, builds and automated testing |
| Cloud browser | Reference inspection and visual acceptance testing |
| Remote Desktop Commander | Optional Mac mini development and execution |

# Future integrations

Resend for transactional emails, newsletters and notifications; Gemini and Perplexity API access for independent research and evidence review if selected; Sentry for error monitoring; [Trigger.dev](http://Trigger.dev) or Inngest for background ingestion and durable workflows; YouTube Data API for automated interview discovery and metadata; X API for permitted public-statement ingestion.

These are not immediate blockers. Application runtime credentials are separate from ChatGPT-connected tools; configure securely without committing secrets to GitHub.

# Mac mini option

The Mac mini can serve as an additional development resource for local REA evaluation, browser testing on another OS, persistent development sessions, Node.js/Python workers, local database development, long-running asset acquisition and independent build verification.

Registered Desktop Commander devices were offline at preflight. Start with the cloud environment. Bring the Mac mini online where it offers concrete benefit. [Device management](https://mcp.desktopcommander.app/).

# Estimated monthly infrastructure budget

| Category | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Hosting | $0–20 | $0–25 | $20–100 |
| Database | $0 | $0–25 | $25–100 |
| AI processing | $0–10 | $20–100 | $100–500 |
| Storage | $0–5 | $0–15 | $10–50 |
| Email & analytics | $0–5 | $0–25 | $20–100 |
| Total | $0–40 | $20–190 | $175–850 |

Planning estimates, not verified vendor quotations. Excludes labor, paid data licensing, unusual traffic spikes and administrative costs. A curated archive with modest traffic can operate inexpensively. Automated ingestion, frequent multi-model evaluation and licensed intelligence feeds become material costs at scale.

# Approved configuration

| Decision | Configuration | State |
| --- | --- | --- |
| Branding | Singularity Hub; independent identity and wordmark | Approved |
| GitHub | Dedicated private repository; main branch | Approved; created and renamed |
| Supabase | Dedicated new project, isolated from existing projects | Approved; provisioning deferred until build; verify free capacity first |
| Deployment | Controlled Vercel staging; no public production release | Approved; not provisioned |
| Assets and content | Authorized original non-brand assets and accessible content; preserve rights and evidence provenance; Figma intake | Approved; capture and asset transfer pending |
| Infrastructure | Free tiers first; explicit approval before any paid commitment | Approved |
| Development | Parallel cloud agents; integrated cloud-browser QA; Mac mini optional | Approved |
| Priority | Pixel-perfect frontend, knowledge exploration MVP, forecast tracker, editorial CMS | Approved |
| Technical stack | Next.js / TypeScript / Supabase / GitHub / Vercel | Approved |
| Delivery | One-day intensive MVP attempt; quality gates govern acceptance | Approved target, not guarantee |
| Build start | Start implementation only after final go-ahead | Awaiting confirmation |
| Design workspace | [Singularity Hub — Design System & UI Baselines](https://www.figma.com/design/I4yoLkbaQsq5NTWHlGrBUh) | Created; intake matrix initialized; capture and original files pending |

## Remaining execution dependencies

- Verify free-tier availability and the correct Supabase organization before provisioning.
- Establish the five-viewport visual baseline and authorized asset manifest. Editable external-page capture into Figma requires a Playwright MCP connection or an uploaded authorized screen/asset package; no actual screenshots or original asset files have been imported yet.
- Confirm numerical visual-difference acceptance threshold, intentional Singularity Hub brand deviations, and authenticated-state access as needed.
- Optional: asset/content export, exact REA repository link, or Mac mini availability.
- Final implementation go-ahead remains pending. No billable commitments or public production release without approval.

# Readiness statement

Configuration is approved. The dedicated private repository is renamed and Figma workspace initialized. Application implementation, Supabase provisioning, controlled Vercel deployment and paid commitments have not begun; final implementation go-ahead remains pending.
