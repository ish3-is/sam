# System Architecture

**Project:** A Forensic-Ready Deep Learning Framework for Attack Detection and Root-Cause Analysis in Cyber Systems
**Date:** 30 August 2026
**Status:** FINAL end-to-end architecture (Phase 5 blueprint). Every component specifies input/output/tech/algorithm/
format/dependencies/metric.

## Pipeline (per PROJECT_SPEC §7, refined)

| # | Component | Input | Output | Technology | Algorithm | Data format | Dependencies | Eval metric |
|---|---|---|---|---|---|---|---|---|
| 1 | Data Validation | raw CSV(s) | validated rows | pandas | schema/NaN/Inf check | CSV | - | row counts |
| 2 | Preprocessing | validated rows | clean X, y | sklearn | strip cols, drop dup/NaN, encode, scale (fit TRAIN) | DataFrame/ndarray | RESEARCH_RULES §17 | n_train/val/test |
| 3 | Feature Engineering | X | X' (selected) | sklearn | variance/permutation select | ndarray | feature_config.yaml | F count |
| 4 | IDS Model | X' | ŷ, confidence | 1D-CNN (PyTorch) | Conv1d×2+GAP+Dense | (B,F,1) tensor | architecture_decision.md | PR-AUC/MCC/F1 |
| 5 | Prediction | X' | per-flow preds | same | forward pass | JSON/ndarray | model ckpt | latency |
| 6 | Evidence Generation | pred + raw row | evidence record | framework | schema fill (docs/evidence_schema.md) | JSON | - | completeness |
| 7 | Evidence Hashing | raw row | SHA-256 | hashlib | canonicalize+hash | string | - | integrity |
| 8 | Evidence Store | evidence records | DB rows | SQLite | INSERT | SQLite | schemas/evidence_schema.sql | traceability/retrieval |
| 9 | Event Correlation | evidence (attacks) | incidents | framework | rule+window (correlation_algorithm.md) | JSON/DB | - | correlation acc (proxy) |
| 10 | Timeline Reconstruction | incidents | ordered timeline | framework | sort+MITRE map (timeline_algorithm.md) | DB | - | span-overlap (proxy) |
| 11 | RCA | timeline+RCA inputs | SI-RC | framework | infer_rca (rca_algorithm.md) | DB | - | proxy+uncertainty |
| 12 | XAI | model+sample flows | attributions | SHAP/LIME | DeepExplainer (xai_pipeline.md) | JSON | evidence_id link | usefulness/citation |
| 13 | Optional RAG/LLM | store + query | NL summary | local LLM+Chroma | retrieve+ground (rag_llm_decision.md) | text | HF/Chroma | grounding rate |
| 14 | Investigator Report | all above | report | framework | assemble | Markdown/PDF | - | investigation time |

## Component notes
- Components 1–5 are detection (Exp A/B/C). 6–8 are the forensic-ready evidence layer (Exp D). 9–10 correlation+timeline
  (Exp E/F). 11 RCA (Exp G). 12 XAI (Exp H). 13 optional. 14 integrated (Exp I).
- The detector (4–5) is intentionally simple; the contribution is the forensic layer + integration + evaluation, not a new detector.

## Mermaid diagram: see `docs/system_architecture.mmd`.
