import { useEffect, useState } from "react";

const basePath = process.env.NEXT_PUBLIC_RESEARCH_BASE_PATH ?? "";
export const DEMO = process.env.NEXT_PUBLIC_RESEARCH_MODE === "demo";

export type Matrix = { tp: number; fp: number; tn: number; fn: number };
export type Metric = "precision" | "recall" | "f1" | "roc_auc" | "pr_auc" | "mcc" | "fpr";
export type Metrics = Partial<Record<Metric, number>> & Matrix;
export type Run = { model: string; seed: number; threshold: number; epoch: number | null; val: Metrics; test: Metrics };
export type Summary = { test_size: number; evidence_count: number; incident_count: number; attack_supported_count: number; benign_only_count: number } & Matrix;
export type Detection = {
  confusion_matrix: Matrix; pr_auc: number; roc_auc: number; mcc: number;
  family_diagnostics: Record<string, { total: number; tp: number; recall: number }>;
};
export type Evidence = {
  evidence_id: string; incident_id?: string; source_dataset?: string; source_row_id?: number; timestamp?: string;
  source_ip?: string; destination_ip?: string; source_port?: number; destination_port?: number; protocol?: string;
  evidence_hash?: string; previous_evidence_hash?: string; previous_evidence_id?: string; model_version?: string;
  observed_label?: string; detected_attack?: string; predicted_class?: string; confidence?: number; detection_reference?: string;
};
export type Incident = {
  incident_id: string; event_count: number; attacker_ip?: string; victim_ip?: string; duration_seconds?: number;
  first_timestamp?: string; last_timestamp?: string; evaluation_status?: string;
};
export type Hypothesis = {
  initial_event_evidence_id?: string; inferred_attack_vector?: string; vector_inference_reason?: string;
  affected_asset?: string; confidence?: number; confidence_level?: string; uncertainty?: string[];
  ground_truth_label_distribution?: Record<string, number>; supporting_evidence_ids?: string[]; support_count?: number;
};
export type Bucket = { timestamp: string; count: number };
export type DetectionBucket = { timestamp: string } & Matrix;
export type Provenance = { overall_status: string; pipeline: { step: string; artifact: string; status: string }[];
  audit_history: { step: string; artifact: string; status: string; note?: string }[] };
export type GlobalXai = { sample_size: number; top_15_features?: Importance[]; top_10_features?: Importance[] };
export type Importance = { feature: string; mean_abs_shap: number };
export type LocalXai = { representative: string; sample_index: number; prediction: number;
  top_positive: { feature: string; shap_value: number }[]; top_negative: { feature: string; shap_value: number }[] };
export type Dataset = {
  rows_before_cleaning: number; rows_after_cleaning: number; n_nan_inf_removed: number; n_duplicates_removed: number;
  n_nan_label_rows_removed: number; split_counts: Record<string, number>;
  class_distribution_binary: Record<string, Record<string, number>>;
  class_distribution_multiclass: Record<string, Record<string, number>>;
  model_features: string[]; feature_statistics: Record<string, { n: number; min: number; max: number; mean: number; std: number | null }>;
  files: { name: string; logical_day: string; n_rows_raw: number; n_cols: number; sha256: string }[];
  leakage_controls: Record<string, string | boolean>;
};
type Snapshot = {
  summary: Summary; detection: Detection; evidence: Evidence[]; incidents: Incident[]; provenance: Provenance;
  hypotheses: Record<string, Hypothesis>; timelines: Record<string, Evidence[]>; activity: Record<string, Bucket[]>;
  xai: { global: GlobalXai; ddos: GlobalXai; benign_fp: GlobalXai; local: Record<string, LocalXai>;
    metadata: { explainer: string; background_samples: number; seed: number } };
  models: Run[]; dataset: Dataset; detection_trend: DetectionBucket[];
};
export type PresentationArchive = Pick<Snapshot, "detection" | "summary" | "models" | "evidence" | "incidents" | "activity" | "timelines" | "hypotheses" | "xai">;
type Page<T> = { total: number; rows: T[] };
export type Sort = "id" | "newest" | "confidence";
export type Integrity = { status: "match" | "mismatch" | "unavailable"; digest?: string };

let archiveRequest: Promise<Snapshot> | undefined;
function archive() {
  archiveRequest ??= json<Snapshot>(`${basePath}/research/snapshot.json`).catch((error) => {
    archiveRequest = undefined;
    throw error;
  });
  return archiveRequest;
}

class RequestError extends Error {
  constructor(public status: number) {
    super(`The data source returned HTTP ${status}.`);
  }
}

async function json<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new RequestError(response.status);
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data;
}

const live = <T,>(path: string) => json<T>(`/api/${path}`);
const idPath = encodeURIComponent;
const read = <T,>(path: string, select: (snapshot: Snapshot) => T) => DEMO ? archive().then(select) : live<T>(path);
const required = <T,>(value: T | undefined) => {
  if (value === undefined) throw new RequestError(404);
  return value;
};

export const research = {
  presentation: (): Promise<PresentationArchive> => archive(),
  summary: () => read("summary", data => data.summary),
  detection: () => read("detection", data => data.detection),
  detectionTrend: () => archive().then(data => data.detection_trend),
  incidents: () => read("incidents", data => data.incidents),
  provenance: () => read("provenance", data => data.provenance),
  dataset: () => archive().then(data => data.dataset),
  models: () => archive().then(data => data.models),
  activity: (id: string) => archive().then(data => data.activity[id] ?? []),
  hypothesis: (id: string) => read(`rca/${idPath(id)}`, data => required(data.hypotheses[id])),
  evidenceDetail: (id: string) => read(`evidence/${idPath(id)}`, data => required(data.evidence.find(row => row.evidence_id === id))),
  integrity: (id: string) => DEMO ? Promise.resolve<Integrity>({ status: "unavailable" }) : live<Integrity>(`evidence/${idPath(id)}/integrity`),
  async evidence(page: number, limit: number, search: string, label: string, sort: Sort): Promise<Page<Evidence>> {
    if (DEMO) {
      const normalized = search.toLowerCase();
      const results = (await archive()).evidence.filter(row => (!label || row.observed_label === label) &&
        [row.evidence_id, row.source_ip, row.destination_ip, row.observed_label].some(value => value?.toLowerCase().includes(normalized)));
      if (sort === "newest") results.reverse();
      if (sort === "confidence") results.sort((a, b) => (b.confidence ?? -1) - (a.confidence ?? -1));
      return { rows: results.slice((page - 1) * limit, page * limit), total: results.length };
    }
    const params = new URLSearchParams({ page: String(page), limit: String(limit), search, label, sort });
    const result = await live<{ evidence: Evidence[]; total: number }>(`evidence?${params}`);
    return { total: result.total, rows: result.evidence };
  },
  async timeline(id: string, page: number, limit: number, label: string, minute: string): Promise<Page<Evidence>> {
    if (DEMO) {
      const rows = required((await archive()).timelines[id]).filter(row =>
        (!label || row.observed_label === label) && (!minute || row.timestamp === minute));
      return { total: rows.length, rows: rows.slice((page - 1) * limit, page * limit) };
    }
    const params = new URLSearchParams({ page: String(page), limit: String(limit), label, minute });
    const result = await live<{ events: Evidence[]; total_events: number }>(`timeline/${idPath(id)}?${params}`);
    return { rows: result.events, total: result.total_events };
  },
  async xai(cohort: "global" | "ddos" | "benign_fp") {
    const data = (await archive()).xai;
    const cohorts = { global: data.global, ddos: data.ddos, benign_fp: data.benign_fp };
    if (cohort === "global" && !DEMO) cohorts.global = await live<GlobalXai>("xai/global");
    return { cohort: cohorts[cohort], cohorts, metadata: data.metadata, examples: Object.entries(data.local) };
  },
  async xaiDetail(id: string) {
    try {
      return await read(`xai/evidence/${idPath(id)}`, data => required(data.xai.local[id]));
    } catch (error) {
      if (error instanceof RequestError && error.status === 404) return null;
      throw error;
    }
  },
};

type Resource<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T };

export function useResearch<T>(key: string, load: () => Promise<T>) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ key: string; revision: number; result: Resource<T> }>();
  useEffect(() => {
    let active = true;
    load().then(
      data => { if (active) setState({ key, revision, result: { status: "ready", data } }); },
      error => { if (active) setState({ key, revision, result: { status: "error", message: error instanceof Error ? error.message : "Request failed." } }); },
    );
    return () => { active = false; };
    // The key captures the inputs of each request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, revision]);
  const result: Resource<T> = state?.key === key && state.revision === revision ? state.result : { status: "loading" };
  return { result, retry: () => setRevision(value => value + 1) };
}
