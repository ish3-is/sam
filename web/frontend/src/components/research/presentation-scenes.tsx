"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Activity, Binary, CircuitBoard, Database, Fingerprint, GitBranch, Hash, Layers, Network, ScanLine, Shield, ShieldCheck } from "lucide-react";
import { useLocale } from "@/lib/locale";
import { type Incident, type Metric, type PresentationArchive } from "@/lib/research";
import { Empty, decimal, number, percent } from "./shared";

export const sequence = (index: number) => ({ "--sequence": index }) as CSSProperties;
const terminal = "dir-ltr";

const points = [[68, 73], [127, 153], [80, 230], [180, 42], [205, 102], [195, 211], [266, 266], [343, 153], [283, 91], [449, 63],
  [487, 147], [449, 235], [562, 37], [589, 112], [579, 184], [561, 267], [626, 225]] as const;
const connections = [[0,1],[0,3],[1,2],[1,4],[1,5],[2,5],[3,4],[4,8],[5,6],[4,7],[5,7],[8,7],[8,9],[6,11],
  [7,9],[7,10],[7,11],[9,12],[9,13],[10,13],[10,14],[11,14],[11,15],[13,14],[14,16],[15,16]] as const;

export function OpeningNetwork() {
  return <div className="defense-network" aria-hidden="true">
    <svg viewBox="0 0 680 320" focusable="false">
      <defs><radialGradient id="network-core"><stop stopColor="#59d7ed" stopOpacity=".35" /><stop offset="1" stopColor="#59d7ed" stopOpacity="0" /></radialGradient></defs>
      <circle cx="343" cy="153" r="115" fill="url(#network-core)" />
      {[42, 70, 107].map(radius => <circle key={radius} className="network-orbit" cx="343" cy="153" r={radius} />)}
      {connections.map(([a, b], index) => <line className="network-link" key={`${a}-${b}`} x1={points[a][0]} y1={points[a][1]}
        x2={points[b][0]} y2={points[b][1]} pathLength="1" style={sequence(index % 12)} />)}
      {points.map(([x, y], index) => <circle className="network-point" key={x + y} cx={x} cy={y} r={index === 7 ? 8 : index % 3 === 0 ? 4 : 2.8} style={sequence(index % 8)} />)}
    </svg>
    <div className="network-insignia"><Shield size={31} strokeWidth={1.4} /></div>
  </div>;
}

function SceneHeading({ title, detail }: { title: string; detail?: string }) {
  return <div className="scene-heading"><h2>{title}</h2>{detail && <p>{detail}</p>}</div>;
}

export function TrafficScene() {
  const { t } = useLocale();
  const [replay, setReplay] = useState(0);
  return <>
    <SceneHeading title={t("From traffic to a detection signal")} detail={t("Illustrative traffic flow. Detector results are presented separately.")} />
    <div className="traffic-run" key={replay}>
      <div className="traffic-sources">
        <span><Network size={17} />{t("Network Traffic")}</span>
        <div className="traffic-track" aria-hidden="true">{[0,1,2,3,4,5].map(index => <i key={index} data-flagged={index === 2 || index === 5} style={sequence(index)} />)}</div>
      </div>
      <div className="traffic-detector"><ScanLine size={27} /><strong>1D-CNN</strong><small>{t("Detection")}</small></div>
      <div className="traffic-outcomes">
        <div><i />{t("Benign")}</div><div><i />{t("Flagged flow")}</div>
      </div>
    </div>
    <div className="scene-foot"><span>{t("Flagged flows can enter the evidence workflow.")}</span><button type="button" className="button" onClick={() => setReplay(value => value + 1)}>{t("Replay flow")}</button></div>
  </>;
}

type FlowStep = { label: string; detail: string; icon: typeof Network };
const architecture: FlowStep[] = [
  { label: "Network Traffic", detail: "Eight CIC-IDS2017 CSV captures provide labeled benchmark network flows.", icon: Network },
  { label: "Data Preprocessing", detail: "Validate and clean the CSVs, enforce the temporal split, and fit preprocessing on training data only.", icon: Layers },
  { label: "Deep Learning Models", detail: "Compare six architectures across seeds 42, 123, and 2026 on frozen partitions.", icon: CircuitBoard },
  { label: "Detection", detail: "The designated seed-42 1D-CNN produces binary predictions at the frozen 0.70 threshold in the integration pilot.", icon: ScanLine },
  { label: "Forensic Evidence", detail: "Store canonical SHA-256 digests and experimental predecessor links in SQLite.", icon: Database },
  { label: "Root-Cause Analysis", detail: "Infer incident hypotheses from observable characteristics and report unsupported causal attributes as UNKNOWN.", icon: GitBranch },
];

function Flow({ steps, active, onSelect }: { steps: FlowStep[]; active: number; onSelect: (index: number) => void }) {
  const { t } = useLocale();
  return <div className={`scene-flow ${steps.length === 6 ? "scene-flow-architected" : ""}`}>
    {steps.map(({ icon: Icon, label }, index) => <button key={label} className="scene-node" style={sequence(index)}
      type="button" aria-pressed={active === index} onClick={() => onSelect(index)}>
      <bdi className="node-order">{String(index + 1).padStart(2, "0")}</bdi><Icon size={23} strokeWidth={1.5} /><span>{t(label)}</span>
    </button>)}
  </div>;
}

export function FrameworkScene() {
  const { t } = useLocale();
  const [active, setActive] = useState(0);
  return <>
    <SceneHeading title={t("System architecture")} detail={t("Select a stage to see what it contributes.")} />
    <Flow steps={architecture} active={active} onSelect={setActive} />
    <div className="scene-detail" aria-live="polite"><strong>{t(architecture[active].label)}</strong><p>{t(architecture[active].detail)}</p></div>
  </>;
}

const models = [
  ["logistic_regression", "Logistic Regression"], ["random_forest", "Random Forest"], ["xgboost", "XGBoost"],
  ["mlp", "MLP"], ["1d_cnn", "1D-CNN"], ["cnn_lstm", "CNN-LSTM"],
] as const;
const metricChoices = [["pr_auc", "Average precision"], ["f1", "F1 score"], ["recall", "Recall"]] as const;
type Comparison = typeof metricChoices[number][0];

export function ModelsScene({ data }: { data: PresentationArchive }) {
  const { t } = useLocale();
  const [metric, setMetric] = useState<Comparison>("pr_auc");
  const [model, setModel] = useState<string>("1d_cnn");
  const runs = data.models.filter(run => run.model === model);
  function valuesFor(id: string, metric: Metric) {
    return data.models.filter(run => run.model === id).flatMap(run => {
      const value = run.test[metric];
      return value == null ? [] : [value];
    });
  }
  return <>
    <SceneHeading title={t("TEST performance")} detail={t("Mean across archived seeds 42, 123 and 2026. Average precision is stored as PR-AUC.")} />
    <label className="field scene-select">{t("Chart metric")}<select value={metric} onChange={event => setMetric(event.target.value as Comparison)}>
      {metricChoices.map(([id, label]) => <option key={id} value={id}>{t(label)}</option>)}</select></label>
    <ul className="model-comparison" key={metric}>{models.map(([id, name], index) => {
      const values = valuesFor(id, metric);
      const mean = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined;
      return <li key={id} style={sequence(index)}><button type="button" aria-pressed={model === id} onClick={() => setModel(id)}>
        <bdi>{name}</bdi><span className="model-track" aria-hidden="true"><i style={{ "--extent": mean ?? 0 } as CSSProperties} /></span>
        <bdi>{mean == null ? t("Unavailable") : percent(mean)}</bdi></button></li>;
    })}</ul>
    <div className="scene-detail"><strong><bdi>{models.find(([id]) => id === model)?.[1]}</bdi></strong>
      <div className="run-values">{runs.map(run => <span key={run.seed}>{t("Seed")} <bdi>{run.seed}</bdi> <bdi className="scene-measure">{run.test[metric] == null ? t("Unavailable") : percent(run.test[metric])}</bdi></span>)}</div>
    </div>
  </>;
}

const evidenceSteps: FlowStep[] = [
  { label: "Flag suspicious event", detail: "The detector flagged the flow for evidence capture.", icon: ScanLine },
  { label: "Generate record", detail: "The evidence record links to a source row and detector run.", icon: Fingerprint },
  { label: "Compute SHA-256", detail: "The archived digest represents the canonical flow payload.", icon: Hash },
  { label: "Store in SQLite", detail: "The evidence store preserves the record and its lineage.", icon: Database },
  { label: "Verify integrity", detail: "Local verification recomputes SHA-256 and compares it with the archived digest.", icon: ShieldCheck },
];

export function EvidenceScene({ data }: { data: PresentationArchive }) {
  const { t } = useLocale();
  const [step, setStep] = useState(0);
  const record = data.evidence.find(row => row.evidence_hash);
  if (!record) return <Empty>{t("No archived example is available.")}</Empty>;
  return <>
    <SceneHeading title={t("Evidence capture workflow")} detail={t("Archived record. The animation reveals its stored digest.")} />
    <Flow steps={evidenceSteps} active={step} onSelect={setStep} />
    <div className="scene-detail evidence-readout" aria-live="polite">
      <strong>{t(evidenceSteps[step].label)} <bdi className={terminal}>{record.evidence_id}</bdi></strong>
      <p>{t(evidenceSteps[step].detail)}</p>
      {step === 0 && <p>{t("Observed label")} <bdi>{t(record.observed_label ?? "UNKNOWN")}</bdi></p>}
      {step === 1 && <p>{t("Source reference")} <bdi className={terminal}>{record.source_dataset} / {record.source_row_id}</bdi></p>}
      {step === 2 && <code key={step} className="scene-hash" dir="ltr">{record.evidence_hash}</code>}
      {step === 3 && <p><bdi className={terminal}>{record.detection_reference}</bdi> · SQLite</p>}
      {step === 4 && <p>{t("Digest recomputation is available in the local evidence view.")}</p>}
    </div>
  </>;
}

function IncidentPicker({ data, selected, onSelect }: { data: PresentationArchive; selected: string; onSelect: (value: string) => void }) {
  const { t } = useLocale();
  return <label className="field scene-select">{t("Incident")}<select value={selected} onChange={event => onSelect(event.target.value)}>
    {data.incidents.map(incident => <option key={incident.incident_id} value={incident.incident_id}>{incident.incident_id}</option>)}
  </select></label>;
}

function leadIncident(incidents: Incident[]) {
  return incidents.reduce<Incident | undefined>((lead, incident) => lead && lead.event_count >= incident.event_count ? lead : incident, undefined)?.incident_id ?? "";
}

export function TimelineScene({ data }: { data: PresentationArchive }) {
  const { t } = useLocale();
  const [id, setId] = useState(() => leadIncident(data.incidents));
  const [minute, setMinute] = useState("");
  const [record, setRecord] = useState("");
  const incident = data.incidents.find(item => item.incident_id === id);
  const activity = data.activity[id] ?? [];
  const activeMinute = minute || activity[0]?.timestamp;
  const records = (data.timelines[id] ?? []).filter(event => event.timestamp === activeMinute);
  const peak = Math.max(1, ...activity.map(bucket => bucket.count));
  const axis = (time: string) => time.split(" ").at(-1) || time;
  if (!incident) return <Empty>{t("No archived example is available.")}</Empty>;
  return <>
    <SceneHeading title={t("Incident timeline")} detail={t("Select a capture minute to inspect archived events.")} />
    <IncidentPicker data={data} selected={id} onSelect={value => { setId(value); setMinute(""); setRecord(""); }} />
    <div className="scene-timeline" key={id} role="group" aria-label={t("Historical evidence records by capture minute")}
      style={{ "--buckets": Math.max(1, activity.length) } as CSSProperties}>
      {activity.map((bucket, index) => <button type="button" key={bucket.timestamp} aria-pressed={activeMinute === bucket.timestamp}
        style={{ ...sequence(index), "--extent": 0.12 + 0.88 * bucket.count / peak } as CSSProperties}
        aria-label={t("{time} · {count} events", { time: bucket.timestamp, count: number(bucket.count) })}
        title={t("{time} · {count} events", { time: bucket.timestamp, count: number(bucket.count) })}
        onClick={() => { setMinute(bucket.timestamp); setRecord(""); }}><i aria-hidden="true" /></button>)}
    </div>
    {!!activity.length && <div className="timeline-axis"><bdi>{axis(activity[0].timestamp)}</bdi><bdi>{axis(activity[activity.length - 1].timestamp)}</bdi></div>}
    <div className="scene-detail">
      <details><summary>{t("Incident details")} · <bdi>{id}</bdi></summary>
        <p>{t("{count} events · {status}", { count: number(incident.event_count), status: t(incident.evaluation_status?.toLowerCase().replaceAll("_", "-") ?? "UNKNOWN") })}</p>
        <p><bdi dir="ltr">{incident.first_timestamp}</bdi> – <bdi dir="ltr">{incident.last_timestamp}</bdi></p>
      </details>
      <p className="timeline-sample-title">{t("Public evidence sample")} · <bdi dir="ltr">{activeMinute}</bdi></p>
      {!records.length ? <p>{t("No sampled records are available for this minute.")}</p> : <div className="timeline-records">
        {records.map(event => <button className="button" key={event.evidence_id} aria-expanded={record === event.evidence_id}
          type="button" onClick={() => setRecord(record === event.evidence_id ? "" : event.evidence_id)}><bdi>{event.evidence_id}</bdi></button>)}
      </div>}
      {record && <p className="selected-event">{t("Observed label")} <bdi>{t(records.find(event => event.evidence_id === record)?.observed_label ?? "UNKNOWN")}</bdi></p>}
    </div>
  </>;
}

const reasoning: FlowStep[] = [
  { label: "Detected attack", detail: "The detector output identifies a flow for review.", icon: Activity },
  { label: "Evidence records", detail: "Captured evidence supports a traceable incident reconstruction.", icon: Fingerprint },
  { label: "SI-RC hypothesis", detail: "Rule-based interpretation · causal attribution remains UNKNOWN.", icon: GitBranch },
  { label: "SHAP interpretation", detail: "SHAP attributes a model logit to input features. The feature rankings help explain the detector’s behavior.", icon: Binary },
];

export function ReasoningScene({ data }: { data: PresentationArchive }) {
  const { t } = useLocale();
  const [id, setId] = useState(() => leadIncident(data.incidents));
  const [active, setActive] = useState(2);
  const hypothesis = data.hypotheses[id];
  if (!hypothesis) return <Empty>{t("No archived example is available.")}</Empty>;
  return <>
    <SceneHeading title={t("Evidence to hypothesis")} detail={t("Rule-based interpretation · causal attribution remains UNKNOWN.")} />
    <IncidentPicker data={data} selected={id} onSelect={setId} />
    <Flow steps={reasoning} active={active} onSelect={setActive} />
    <div className="scene-detail" aria-live="polite"><strong>{t(reasoning[active].label)}</strong><p>{t(reasoning[active].detail)}</p>
      {active === 0 && <p>{t("Benchmark support")} · {t(data.incidents.find(item => item.incident_id === id)?.evaluation_status?.toLowerCase().replaceAll("_", "-") ?? "UNKNOWN")}</p>}
      {active === 1 && <p>{t("Supporting records")} <bdi>{number(hypothesis.support_count ?? hypothesis.supporting_evidence_ids?.length)}</bdi></p>}
      {active === 2 && <><p className="scene-accent">{t(hypothesis.inferred_attack_vector ?? "UNKNOWN")}</p>
        <p>{t(hypothesis.vector_inference_reason ?? "UNKNOWN")}</p></>}
      {active === 3 && <p>{t("SHAP describes model behavior; the incident hypothesis uses separate rules.")}</p>}
    </div>
  </>;
}

export function ShapScene({ data }: { data: PresentationArchive }) {
  const { t } = useLocale();
  const entries = Object.entries(data.xai.local);
  const [id, setId] = useState(entries[0]?.[0] ?? "");
  const selected = data.xai.local[id];
  if (!selected) return <Empty>{t("No archived example is available.")}</Empty>;
  const rows = [...selected.top_positive.slice(0, 3), ...selected.top_negative.slice(0, 3)];
  const peak = Math.max(1, ...rows.map(row => Math.abs(row.shap_value)));
  return <>
    <SceneHeading title={t("Signed feature contributions")} detail={t("Three largest archived contributions per direction, in model logit units.")} />
    <label className="field scene-select">{t("Representative flow")}<select value={id} onChange={event => setId(event.target.value)}>
      {entries.map(([key, flow]) => <option value={key} key={key}>{key} · {t(flow.representative.replaceAll("_", " "))}</option>)}</select></label>
    <div className="shap-legend"><span><i />{t("Raises model logit")}</span><span><i />{t("Lowers model logit")}</span></div>
    <ol className="scene-shap" key={id}>{rows.map((row, index) => <li key={row.feature} style={sequence(index)}>
      <span>{t(row.feature)}</span><span className="shap-track" aria-hidden="true"><i data-negative={row.shap_value < 0}
        style={{ "--extent": Math.abs(row.shap_value) / peak } as CSSProperties} /></span>
      <bdi dir="ltr">{row.shap_value > 0 ? "+" : ""}{decimal(row.shap_value, 3)}</bdi>
    </li>)}</ol>
    <div className="scene-detail"><strong>{t("Individual flow explanation")}</strong>
      <p>{t("{id} · source row {row} · model output {output} · predicted ATTACK at threshold 0.70.", { id, row: number(selected.sample_index), output: percent(selected.prediction) })}</p>
    </div>
  </>;
}

function Counter({ value, format }: { value: number; format: (value: number) => string }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    let frame: number;
    const start = performance.now();
    function tick(now: number) {
      const progress = Math.min(1, (now - start) / 660);
      setShown(motion.matches ? value : value * (1 - (1 - progress) ** 3));
      if (progress < 1 && !motion.matches) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <><bdi aria-hidden="true">{format(shown)}</bdi><span className="defense-sr">{format(value)}</span></>;
}

export function ResultsScene({ data }: { data: PresentationArchive }) {
  const { t } = useLocale();
  const { tp, fp, fn } = data.detection.confusion_matrix;
  const precision = tp + fp ? tp / (tp + fp) : null;
  const recall = tp + fn ? tp / (tp + fn) : null;
  const stats: { label: string; value: ReactNode }[] = [
    { label: "Holdout flows", value: <Counter value={data.summary.test_size} format={value => number(Math.round(value))} /> },
    { label: "Evidence records", value: <Counter value={data.summary.evidence_count} format={value => number(Math.round(value))} /> },
    { label: "Precision", value: precision === null ? t("Unavailable") : <Counter value={precision} format={percent} /> },
    { label: "Recall", value: recall === null ? t("Unavailable") : <Counter value={recall} format={percent} /> },
  ];
  return <>
    <SceneHeading title={t("Historical pilot results")} detail={t("Seed 42 · threshold 0.70")} />
    <dl className="scene-results">{stats.map(({ label, value }, index) =>
      <div key={label} style={sequence(index)}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl>
    {recall !== null && <div className="result-coverage">
      <div className="result-track" aria-hidden="true"><i style={{ "--extent": recall } as CSSProperties} /></div>
      <p><bdi>{number(tp)}</bdi> {t("Detected attacks")} <span aria-hidden="true">·</span> <bdi>{number(fn)}</bdi> {t("Missed attacks")}</p>
    </div>}
    <div className="scene-detail results-foot"><p><strong>{t("Correlated incidents")}</strong> <bdi>{data.summary.incident_count}</bdi></p>
      <p>{t("{attack} attack-supported · {benign} benign-only", { attack: data.summary.attack_supported_count, benign: data.summary.benign_only_count })}</p></div>
  </>;
}
