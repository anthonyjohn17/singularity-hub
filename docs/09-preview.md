# Singularity Hub · Private acceptance report

December 28, 2026 · [Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b) · [Review branch](https://github.com/anthonyjohn17/singularity-hub/tree/feat/hub-preview)

## Review screens

[Desktop home](qa/Home-1440.png) · [Mobile home](qa/Home-390.png) · [Desktop tracker](qa/Forecasts-1440.png) · [Mobile tracker](qa/Forecasts-390.png)

The browser renders real React elements. The PNG files above are QA artifacts and are never used as interface elements. [Figma](https://www.figma.com/design/I4yoLkbaQsq5NTWHlGrBUh) contains the six original featured portraits, reusable navigation and ten editable frames. The Home frames cover the header, search and portrait grid. Forecast frames cover the tracker. The Figma text layers use Tinos and Arimo as substitutes. Browser CSS retains the measured Georgia and Arial font stacks.

## Evidence

- Next.js 16 App Router and TypeScript compiled successfully. The production server resolved five representative direct routes and returned HTTP 404 for an unknown path.
- The integrated Chromium suite passed 11 tests. The interactions cover navigation, search, profile filters, the forecast list, vote changes and withdrawal, saving and reopening an idea, and guest exclusion from publishing. The suite uses controlled service responses and performs no live writes.
- A separate [layout run](qa/route-checks.json) exercised 48 routes and states at 320, 390, 768, 1024, 1440 and 1920 CSS pixels. It found no document-level horizontal overflow or uncaught script errors. This does not evaluate every nested scroll area, overlay or long-form article.
- [First-viewport comparison](qa/visual-differences.csv) reports the percentage of changed pixels for nine templates at five widths. The viewport pairs were 390×844, 768×1024, 1024×768, 1440×900 and 1920×1080 at scale 1. Guest sessions used local assets. External requests were blocked, including votes and video players. The reference used the authorized captured page, available public data and matching hover positions on desktop forecast cards. Each score counts pixels whose absolute RGB channel differences, converted to grayscale, exceed 16 out of 255. Branding was included in the score. No image areas were masked. The median was 0.27% and the maximum was 1.80% on the mobile homepage.
- Known visual differences include the independent wordmark and title, editorial labels, extra forecast filters, live totals, account screens and editorial tools. Physical iOS and Android devices, Safari, Firefox, active media and every signed-in state remain outside this comparison. No page-wide pixel identity is claimed.
- 309 committed public and data files have SHA-256 checksums. The inventory includes 231 directory portraits, six featured portraits, twelve book jackets and locally stored illustrations. Interviews use the publisher’s player and remote thumbnails with local fallbacks. Source videos are not bundled.

## Data and access

The isolated JA Supabase project contains 231 people, 320 organizations, 679 affiliations, 1,537 works, 1,650 source URLs, 219 ideas, 36 published forecasts and 72 history records. Schema inspection found row security enabled on all Hub tables. The public client could read published forecasts and aggregate totals. Anonymous reads of the private editor and feedback tables were denied. No editor role was assigned. The five migration timestamps match the hosted history. Regenerating 23 import batches produced an identical catalog manifest.

Authenticated access still needs end-to-end verification using a verified account and a deliberately granted editor role. Guest votes and local preferences are device-specific. Only authenticated ballots count in public totals. The Studio supports draft, review, publication, archival, revision history and moderation. Local catalog data remains a dated snapshot. Published content is available through Editions and search. Some specialized views rely on the bundled snapshot until a reviewed refresh.

## Release conditions

- Accept the independent branding and outstanding template differences on a protected review URL. Preview builds require both Supabase browser settings. The repository's Vercel build guard rejects production and missing environment configuration. The default branch has automatic Vercel deployment disabled in project source.
- Configure the eventual approved authentication callback addresses and test account confirmation, recovery, private saves, signed-in voting, editorial publication and rollback. Review input limits, abuse protection, privacy text and asset clearances before public distribution.
- Verify playback and source availability. Email preferences are intake records only. No newsletter delivery provider, automated ingestion, autonomous editorial publishing, model billing or production rollout is enabled. Reader reactions influence personal rankings. A global thought-provoking score remains future work.
