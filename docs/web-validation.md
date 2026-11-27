# Research workbench validation

Validated 27 November 2026 on Windows with Node.js 24.13.1, Python 3.12.1, and Microsoft Edge driven by Playwright.

| Check | Result |
| --- | --- |
| Dependency installation and lint | `npm ci` and `npm run lint` passed |
| Local production build | `npm run build` passed and `npm start` served the app with FastAPI |
| GitHub Pages production build | `npm run build:pages` passed and `npm run preview:pages` served the output at `/sam/` |
| Routes and assets | All 20 user-facing routes loaded in both builds, including five directly loaded and refreshed incident routes |
| Browser output | No failed assets, browser console errors, or page exceptions on the tested navigation and interaction paths |
| Static independence | Browser requests stayed under `/sam/` and made zero API calls. Detection and capture-time trends also rendered after stopping both local services |
| Responsive layouts | Tested at 1,440, 1,280, 768, 390, and 320 pixels. No page-level horizontal overflow on the checked views. Reviewed desktop and mobile captures |
| Backend regression tests | 46 passed. Three deprecation warnings were emitted by the existing FastAPI and Starlette startup and test-client APIs |
| Snapshot and workflow | Verified sample counts, absence of raw flow references and IP literals, direct route exports, and the workflow's build-to-deploy dependency |

## Browser scenarios

- Overview architecture stage selection, navigation to detector analysis, confusion-matrix selection, attack-family recall, and capture-time metric and window selection.
- Evidence pagination, ID search, class filter, sorting, modal dismissal via Escape, and link from evidence to SHAP and back. The local browser recomputed the SHA-256 digest for `EVT-000001` and reported a match.
- Incident deep link and refresh, activity window and minute selection, and inspection of the archived T1498 hypothesis.
- Model holdout, seed, metric, and model selection. The dataset check covered partition switching, binary class counts, feature statistics, and an empty feature search.
- Presentation chapter navigation, full-screen toggle, and return to the dashboard. Mobile navigation opened and selected a module.
- A deliberately interrupted snapshot request exposed the error and retry controls. Retry recovered the overview. An unknown incident path returned the custom 404 with a working overview link.

## Evidence preservation

The first run of the legacy evidence tests overwrote five pilot raw-flow files because it reused the production raw-flow directory. Test payloads now go to a temporary directory. The five affected payloads were reconstructed using the existing TEST CSV discovery and cleaning path, checked against the frozen SQLite digest before replacement, and checked again after restoration. A subsequent audit recomputed all 16,670 SHA-256 digests and found 16,670 matches. The evidence database and archived metrics were used as the reference.

The nine detection time bins reconcile to 511,804 TEST flows and match the pilot confusion matrix across all four outcomes. The exporter verifies that the reconstructed rows have the same label vector as the frozen prediction archive before computing those bins.

## Deployment status

GitHub Pages was tested with the local production export at its repository base path. Publishing on GitHub remains pending. The workspace lacks Git metadata and the referenced GitHub repository was empty when inspected. [Referenced GitHub repository](https://github.com/ish3-is/sam)

Run the builds from `web/frontend` using the repository README. From the repository root, run `python -m pytest -q tests web/backend/tests` with the API dependencies, pytest, and httpx installed.
