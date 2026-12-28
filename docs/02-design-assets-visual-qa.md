# 02 · Pixel-Perfect Design, Assets & Visual QA

> Planning snapshot from [Notion Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) on 2026-12-28. [Open source document](https://app.notion.com/p/4446d16635bc8182869ecbc0f9b142bd). Notion remains the living project reference. Branding and configuration approvals are reconciled as of December 28, 2026; implementation has not started.

**Visual acceptance specification · Approved objective; detailed measurements pending**

# Singularity Hub visual design

The Singularity Hub editorial design language combines:

- Large classical serif headings.
- Highly readable sans-serif interface text.
- Subtle paper-like backgrounds.
- Monochromatic portraits.
- Fine horizontal dividing lines.
- Minimal card chrome.
- Restrained warm accent colors.
- Generous whitespace.
- Clear source attribution.
- A deliberate absence of distracting gradients and excessive dashboard elements.

It feels like a cross between a scientific journal, encyclopedia and modern digital newspaper.

The initial desktop review revealed a single-row header, central hero/search, six featured portraits, a daily feature row and multi-column editorial modules. Narrow-screen review showed stacked modules, split header rows and compact interactive controls. Exact measurements remain pending.

# Responsive behavior

| Component | Desktop | Narrow screen |
| --- | --- | --- |
| Header | Single horizontal navigation row | Brand and subscription above navigation |
| Featured people | Six portraits across | Multiple rows |
| Homepage sections | Multiple content columns | Stacked content |
| Search | Centralized field | Near full-width |
| Filters | Horizontal alignment | Wrapped or compact controls |
| Profile header | Wider biography structure | Compact portrait and biographical information |
| Career timeline | Extended horizontal sequence | Horizontally scrollable |
| Forecasts | Wider cards and controls | Stacked cards and actions |

A full implementation requires a dedicated responsive audit rather than relying on automatic CSS scaling.

# Fidelity acceptance criteria

| Level | What must match |
| --- | --- |
| Visual | Typography, colors, assets, shadows, borders |
| Spatial | Margins, alignment, dimensions, grid structure |
| Responsive | Every layout transition and breakpoint |
| Interactive | Hover, focus, active, selected and expanded states |
| Behavioral | Search, filters, navigation and state transitions |
| Content | Authorized assets and content in appropriate placements |
| System | Persistence, authentication, workflows and error handling |

Pixel-perfect fidelity is a non-negotiable quality target, verified against the live reference rather than judged impressionistically. Original authorized assets take precedence over replacements.

# Five viewport validation

| Viewport | Resolution |
| --- | --- |
| Mobile | 390 × 844 |
| Tablet portrait | 768 × 1024 |
| Small desktop | 1024 × 768 |
| Standard desktop | 1440 × 900 |
| Large desktop | 1920 × 1080 |

Each major page template should be tested across all five viewports.

Capture default states; hover and focus; expanded navigation; filtered results; empty search results; loading states; error states; open and collapsed content panels; signed-in and signed-out states; voting states; saved content; video playback; consent dialogs; mobile scrolling; keyboard navigation.

# REA-inspired evidence-driven methodology

Reference candidates: [Opiuz/REA](https://github.com/Opiuz/REA), [morluto/rea](https://github.com/morluto/rea). Exact intended repository remains to be confirmed. REA — Reverse Engineer Anything — investigates application behavior, gathers evidence, understands implementation mechanisms and recreates functionality based on findings. It does not claim to be an automatic pixel-perfect cloning tool.

| Stage | Method |
| --- | --- |
| Discover | Inventory every public route, page template, component and interaction. |
| Capture | Record rendered reference screenshots, responsive layouts, computed styles and authorized assets. |
| Extract | Collect available content, metadata, asset dependencies and entity relationships. |
| Understand | Document behavior, navigation, filtering, interactions and data dependencies. |
| Reconstruct | Independently implement the frontend and backend in the chosen stack. |
| Compare | Generate equivalent screenshots and identify visual or behavioral differences. |
| Refine | Resolve discrepancies and rerun all affected tests. |
| Validate | Verify the complete experience before accepting and deploying it. |

Review relevant REA source, dependencies and license before adopting any additional capabilities. Native binary reverse engineering is not necessary for a browser application.

# Original asset preservation

Original authorized assets take precedence over replacements. User explicitly requested downloads and their use in the independently implemented site.

| Asset category | Approach |
| --- | --- |
| Portrait illustrations | Download and preserve original files |
| Brand logo | Use independent Singularity Hub wordmark; preserve other authorized assets |
| Book illustrations | Preserve authorized files |
| Company symbols | Preserve existing assets with appropriate licensing |
| Scientific diagrams | Preserve authorized illustrations and associated labels |
| Fonts | Identify exact fonts and obtain authorized font files |
| Icons | Identify original icon sets and usage |
| Background textures | Preserve any original visual assets |
| Video covers | Preserve authorized thumbnails or publisher embeds |
| Animations | Reconstruct timing, easing and transitions |

Every collected asset will have a record resembling:

```json
{
  "id": "asset_001",
  "originalUrl": "[source URL]",
  "localPath": "/assets/portraits/example.webp",
  "type": "portrait",
  "format": "webp",
  "width": 600,
  "height": 600,
  "sha256": "[file checksum]",
  "rightsStatus": "authorized",
  "sourcePage": "[reference page]"
}
```

This allows verification that the asset was transferred successfully, the correct version is used, images are not inadvertently compressed or altered, file dimensions and aspect ratios remain correct, unnecessary external hotlink dependencies are removed, and reproduction and redistribution rights are tracked.

An authorized asset or content export would accelerate acquisition. Use legitimately accessible material within confirmed permissions; public accessibility does not itself confer redistribution rights.

# Visual verification process

1. Establish authorized reference screenshots.
2. Define design tokens and asset requirements.
3. Implement responsive page templates.
4. Capture implementation screenshots at identical viewport dimensions.
5. Compare screenshots automatically.
6. Inspect meaningful discrepancies manually.
7. Correct typography, layout and interaction problems.
8. Repeat until the agreed visual acceptance threshold is met.
9. Run cross-browser and accessibility tests.
10. Deploy a staging environment for review.

A successful audit must cover full pages and interactive states, not merely the homepage's first screen.

# Acceptance artifacts

- [ ] Complete reference route and state manifest.
- [ ] Baseline screenshots at all five widths.
- [ ] Computed layout, typography and color token inventory.
- [ ] Original asset manifest with checksums and provenance.
- [ ] Reproduction screenshots matched to each baseline.
- [ ] Visual discrepancy report and remediation log.
- [ ] Functional interaction assertions.
- [ ] Accessibility and cross-browser test results.
- [ ] Documented exceptions and approval criteria.

No numerical screenshot-difference threshold has been approved. Agree on threshold and acceptable dynamic-content differences before claiming pixel-perfect fidelity. Singularity Hub branding is an intentional difference; other authorized visual assets must match verified baselines.

## Figma design workspace

[Singularity Hub — Design System & UI Baselines](https://www.figma.com/design/I4yoLkbaQsq5NTWHlGrBUh) is initialized with a screen/viewport matrix, asset inventory, token/component, forecast tracker, editorial CMS and visual-QA pages. Actual screen capture and original image import remain pending; do not treat the inventory as a verified design baseline.
