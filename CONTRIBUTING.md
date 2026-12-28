# Development workflow

Contributions to the public repository should be suitable for redistribution. Keep all test and user data private.

1. Confirm the next approved milestone in [Project HQ](https://app.notion.com/p/4446d16635bc81ce9808c76ade31af5b).
2. Review the relevant documentation and record open assumptions.
3. Create a focused feature branch (e.g. `feat/forecast-tracker`, `docs/reference-audit`, `fix/responsive-header`).
4. Make small commits with descriptive messages.
5. Verify behavior, accessibility, data provenance, and visual differences across the five target viewports when applicable.
6. Open a pull request with test evidence and explicit known limitations. Require approval before production deployment or irreversible infrastructure changes.
7. Update Notion project state and refresh affected Markdown snapshots intentionally. Do not imply automatic synchronization.

Do not publish a copied asset or source document unless its reuse rights are confirmed. Do not check in real credentials, private user data, or production exports. Database migrations must be reviewed and migration history retained.

Run the production build, asset verification and Playwright suite before review. Do not assume branch protection or automatic synchronization.
