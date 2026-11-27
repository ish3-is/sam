# Research workbench architecture

## Runtime and routing

The Next.js App Router provides the shared shell and module routes. Client components use `src/lib/research.ts` for typed data access, pagination, loading, errors, and retry. The local Next.js build proxies same-origin API calls to FastAPI. The Pages build sets the `/sam` base path, emits an HTML index for every route, prerenders the five archived timeline IDs, and hosts its snapshot and fonts under that same path. Static module links open those HTML files directly. Local module links use the Next.js router.

The workbench uses locally bundled Geist and a navy palette with cyan for active selections, violet for negative SHAP contributions and grouping gaps, and amber for missed attacks and low recall. The overview’s connected pipeline doubles as module navigation. Presentation mode enlarges the same research visuals and omits the workbench rail. The application respects reduced-motion preferences.

| Capability | Local build | GitHub Pages build |
| --- | --- | --- |
| Pilot metrics, artifact lineage | FastAPI | Sanitized snapshot |
| Evidence and timelines | Full archive via FastAPI and SQLite | 41 evidence records and up to 24 timeline events per incident |
| Endpoints | Existing observed addresses | Stable endpoint aliases with source ports omitted |
| Integrity | Per-record SHA-256 recomputation using stored canonical fields | Stored original digests |
| Incidents and SI-RC | Cached correlation, timeline and RCA artifacts | All five incident summaries and hypotheses |
| SHAP | Global and representative lookup via API, cohort archives loaded from snapshot | Precomputed cohort ranks and three representative records |
| Model runs, dataset, detection and timeline trends | Bundled historical aggregates | Same bundled historical aggregates |

Model inference, training, and re-correlation run through the original research scripts. The workbench reads archived outputs. The timeline window changes the grouping of plotted capture-minute counts by gaps. Canonical incident membership remains tied to the frozen run.

## API map

| GET endpoint | Workbench use |
| --- | --- |
| `/api/health` | Backend archive consistency |
| `/api/summary`, `/api/detection` | Historical pilot and detector performance |
| `/api/evidence` | SQLite page, page size, search, observed class, sort |
| `/api/evidence/{id}` | Evidence metadata, predecessor ID, incident membership |
| `/api/evidence/{id}/integrity` | Read-only digest recomputation and match status |
| `/api/incidents`, `/api/incidents/{id}` | Historical incident list and original detail API |
| `/api/timeline/{id}` | Ordered events, optional label and capture-minute filters |
| `/api/rca/{id}` | Rule-based hypothesis and available supporting evidence |
| `/api/xai/global`, `/api/xai/evidence/{id}` | Archived SHAP importance and representative explanation by source row |
| `/api/provenance` | Historical lineage and audit metadata |

Existing API routes remain available. Evidence detail resolves incident membership from the timeline artifacts because some evidence rows lack a SQLite incident ID. Digest recomputation uses the research generator's existing canonical serialization and compares its output to the stored digest. It covers the canonical payload for one record.

## Source artifacts and interpretation

- **Historical integration pilot.** `experiments/audit/FINAL_REPAIRED_seed42_predictions.npz` supplies the confusion counts. Evidence comes from `artifacts/evidence_FINAL_REPAIRED.db`. Correlation, timeline, and SI-RC records come from their `FINAL_REPAIRED` JSON logs.
- **Detection trend.** The exporter recreates the original TEST row order from the CSVs, validates the full label vector against the frozen prediction archive, and exports 30-minute confusion counts. The bucket totals reconcile with the published pilot matrix.
- **Historical binary evaluation.** `experiments/logs/model_phase_results.json` contains six models and three seeds. The model lab reports VAL and TEST with per-seed confusion counts. The logged `pr_auc` value is average precision as computed in `src/models/base_trainer.py`. Seed summaries use population standard deviation.
- **SHAP.** `experiments/xai/xai_results.json` contains cohorts and representatives. Representatives link to evidence through the archived source row index. The stability and small-sample perturbation findings come from `experiments/logs/xai_report.md`.
- **Dataset.** `experiments/logs/data_phase_log.json` supplies verified inventory, partition totals, and class counts. The final semantic feature names come from `artifacts/features/model_features_final_69.txt`. Displayed feature statistics summarize finite unscaled values from the first 256 rows per CSV.
- **Public snapshot.** `scripts/export_web_snapshot.py` selects explicit output fields, removes raw payloads and local paths, aliases endpoints, and retains original evidence IDs, capture times, and hashes. The preview uses full aggregate historical counts and a limited row sample.

Capture labels are benchmark observations, binary outputs are model predictions, and SI-RC vectors are rule-based hypotheses. The model-confidence summary describes detector scores. Causal ground truth and independent custody are outside the benchmark scope.
