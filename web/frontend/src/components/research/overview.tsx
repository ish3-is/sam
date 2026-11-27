"use client";

import { useLocale } from "@/lib/locale";

import { ResearchLink as Link } from "./link";
import { LanguageSwitch } from "./shell";
import { useEffect, useRef, useState } from "react";
import { Activity, ArrowUpRight, Boxes, CircuitBoard, Database, Fingerprint, GitBranch, ListChecks, Maximize, Presentation, ScanLine, ShieldCheck } from "lucide-react";
import { DEMO, research, useResearch, type Detection, type DetectionBucket, type Summary } from "@/lib/research";
import { BarList, Heading, MatrixGrid, Panel, Resource, Stat, decimal, metricRatio, number, percent } from "./shared";

export const title = "A Forensic-Ready Deep Learning Framework for Attack Detection and Root-Cause Analysis in Cyber Systems";

const stages = [
  { name: "Acquisition", Icon: Database, route: "/dataset", detail: "Eight CIC-IDS2017 CSV captures provide labeled benchmark network flows." },
  { name: "Preprocessing", Icon: ListChecks, route: "/dataset", detail: "Validate and clean the CSVs, enforce the temporal split, and fit preprocessing on training data only." },
  { name: "Model evaluation", Icon: Boxes, route: "/models", detail: "Compare six architectures across seeds 42, 123, and 2026 on frozen partitions." },
  { name: "Detection", Icon: ScanLine, route: "/detection", detail: "The designated seed-42 1D-CNN produces binary predictions at the frozen 0.70 threshold in the integration pilot." },
  { name: "Evidence generation", Icon: Fingerprint, route: "/evidence", detail: "Persist predictions with source-row references and observed flow metadata." },
  { name: "Preservation", Icon: ShieldCheck, route: "/provenance", detail: "Store canonical SHA-256 digests and experimental predecessor links in SQLite." },
  { name: "Correlation", Icon: GitBranch, route: "/incidents", detail: "Group predicted-positive evidence using endpoint and temporal criteria, then reconstruct ordered timelines." },
  { name: "SI-RC analysis", Icon: Activity, route: "/si-rc", detail: "Infer incident hypotheses from observable characteristics and report unsupported causal attributes as UNKNOWN." },
  { name: "SHAP interpretation", Icon: CircuitBoard, route: "/explainability", detail: "Explain model logits with DeepExplainer, including cohort ranks and representative flow contributions." },
];

function Architecture({ compact = false }: { compact?: boolean }) {
  const { t } = useLocale();
  const indices = compact ? [0, 3, 5, 6, 7, 8] : stages.map((_, index) => index);
  const [active, setActive] = useState(compact ? 3 : 0);
  const current = stages[active];
  return <div className={`architecture ${compact ? "architecture-compact" : ""}`}>
    <div className="schematic-heading"><span><GitBranch size={16} />{" "}{t("System architecture")}</span><span>{compact ? t("Pipeline overview") : t("Research stages")}</span></div>
    <div className="node-grid">
      {indices.map((index, position) => {
        const stage = stages[index];
        return <button type="button" key={stage.name} aria-pressed={active === index} className="node" onClick={() => setActive(index)}>
          <span className="node-index">{String(position + 1).padStart(2, "0")}</span><stage.Icon size={22} /><span>{t(stage.name)}</span>
        </button>;
      })}
    </div>
    <div className="node-detail" aria-live="polite"><span><strong>{t(current.name)}</strong><small>{t(current.detail)}</small></span>
      <Link className="icon-button" href={current.route} aria-label={t("Open {stage} workspace", { stage: t(current.name) })}><ArrowUpRight className="directional" size={17} /></Link>
    </div>
  </div>;
}

function PilotStats({ summary }: { summary: Summary }) {
  const { t } = useLocale();
  return <div className="stats pilot-stats">
    <Stat label={t("Holdout flows")} value={number(summary.test_size)} context={t("Frozen temporal TEST split")} />
    <Stat label={t("Evidence records")} value={number(summary.evidence_count)} context={t("One per predicted attack")} tone="cyan" />
    <Stat label={t("Correlated incidents")} value={number(summary.incident_count)} context={t("{attack} attack-supported · {benign} benign-only", { attack: summary.attack_supported_count, benign: summary.benign_only_count })} tone="violet" />
    <Stat label={t("Attack recall")} value={percent(metricRatio(summary.tp, summary.tp + summary.fn))} context={t("Seed 42 · threshold 0.70")} tone="amber" />
  </div>;
}

export function Overview() {
  const { t } = useLocale();
  const request = useResearch("summary", research.summary);
  return <>
    <div className="hero">
      <div className="hero-main">
        <h1>{t("Forensic-Ready Deep Learning for Cyber Systems")}</h1>
        <p>{t(title)}</p>
        <div className="hero-actions"><Link className="button primary" href="/presentation"><Presentation size={18} />{t("Start presentation")}</Link>
          <Link className="button" href="/methodology"><Boxes size={17} />{t("Explore methodology")}</Link></div>
        <div className="hero-meta"><span>CIC-IDS2017</span><span>{t("Temporal holdout")}</span><span>FINAL_REPAIRED</span></div>
      </div>
      <Architecture compact />
    </div>
    <section className="pilot-band">
      <div className="section-heading"><div><h2>{t("Historical pilot results")}</h2><p>{t("Forensic integration evaluation · 1D-CNN · seed 42")}</p></div><Link href="/detection" className="text-link">{t("Open detection analysis")}{" "}<ArrowUpRight className="directional" size={16} /></Link></div>
      <Resource request={request}>{summary => <PilotStats summary={summary} />}</Resource>
    </section>
    <div className="split-grid">
      <Panel title={t("Research objectives")}>
        <ul className="objective-list"><li>{t("Compare six models under a leakage-aware temporal split.")}</li><li>{t("Trace flagged flows through evidence, incident grouping, and timeline reconstruction.")}</li><li>{t("Use rule-based SI-RC and SHAP to communicate hypotheses and model behavior.")}</li></ul>
      </Panel>
      <Panel title={t("Implementation and scope")}>
        <dl className="facts"><dt>{t("Benchmark")}</dt><dd>{t("CIC-IDS2017 · 69 detector features")}</dd><dt>{t("Implemented")}</dt><dd>{t("18 binary model runs, evidence, correlation, SI-RC and SHAP")}</dd><dt>{t("Stack")}</dt><dd>Python, PyTorch, scikit-learn, XGBoost, SQLite, FastAPI, Next.js</dd></dl>
      </Panel>
    </div>
  </>;
}

function DetectorMetrics({ detection }: { detection: Detection }) {
  const { t } = useLocale();
  const { tp, fp, tn, fn } = detection.confusion_matrix;
  return <div className="stats">
    <Stat label={t("Precision")} value={percent(metricRatio(tp, tp + fp))} />
    <Stat label={t("Recall")} value={percent(metricRatio(tp, tp + fn))} tone="amber" />
    <Stat label={t("F1 score")} value={decimal(metricRatio(2 * tp, 2 * tp + fp + fn))} />
    <Stat label={t("False positive rate")} value={percent(metricRatio(fp, fp + tn), 4)} />
  </div>;
}

function DetectionTrend({ buckets }: { buckets: DetectionBucket[] }) {
  const { t } = useLocale();
  const [metric, setMetric] = useState<"recall" | "tp" | "fn">("recall");
  const [selection, setSelection] = useState("");
  const selected = buckets.find(bucket => bucket.timestamp.endsWith(selection)) ?? buckets[0];
  const rows = buckets.map(bucket => {
    const value = metric === "recall" ? metricRatio(bucket.tp, bucket.tp + bucket.fn) : bucket[metric];
    return { label: bucket.timestamp.slice(-5), value: value ?? 0, display: metric === "recall" ? percent(value) : number(value) };
  });
  return <div className="split-grid">
    <div><label className="field inline-field">{t("Capture-time metric")}<select value={metric} onChange={event => setMetric(event.target.value as typeof metric)}>
      <option value="recall">{t("Recall")}</option><option value="tp">{t("Detected attacks")}</option><option value="fn">{t("Missed attacks")}</option>
    </select></label>
    <BarList rows={rows} magnitude={metric === "recall" ? 1 : undefined} selected={selected?.timestamp.slice(-5)} onSelect={setSelection} /></div>
    {selected && <div><h3>{t("Window beginning")}{" "}<bdi dir="ltr">{selected.timestamp.replace("T", " ")}</bdi></h3>
      <dl className="facts"><dt>{t("Detected attacks")}</dt><dd>{number(selected.tp)}</dd><dt>{t("Missed attacks")}</dt><dd>{number(selected.fn)}</dd>
        <dt>{t("False positives")}</dt><dd>{number(selected.fp)}</dd><dt>{t("True negatives")}</dt><dd>{number(selected.tn)}</dd></dl></div>}
  </div>;
}

export function DetectionPage() {
  const { t } = useLocale();
  const request = useResearch("detection", research.detection);
  const trend = useResearch("detection-trend", research.detectionTrend);
  const [distribution, setDistribution] = useState("count");
  return <>
    <Heading title={t("Security operations")} detail={t("Historical integration pilot · seed-42 1D-CNN · threshold 0.70 · frozen TEST partition.")}
      action={<Link className="button" href="/models">{t("Compare models")}</Link>} />
    <Resource request={request}>{data => {
      const { tp, fp, tn, fn } = data.confusion_matrix;
      return <div className="stack">
        <div className="notice"><div><strong>{t("Low recall at the frozen operating point")}</strong><p>{t("The detector missed {count} attacks. High precision and ranking performance coexist with low attack coverage at this threshold.", { count: number(fn) })}</p></div></div>
        <div className="stats five"><Stat label={t("Analyzed flows")} value={number(tp + fp + tn + fn)} /><Stat label={t("Detected attacks")} value={number(tp)} tone="cyan" />
          <Stat label={t("Missed attacks")} value={number(fn)} tone="amber" /><Stat label={t("False positives")} value={number(fp)} /><Stat label={t("True negatives")} value={number(tn)} /></div>
        <DetectorMetrics detection={data} />
        <div className="split-grid">
          <Panel title={t("Confusion matrix")} description={t("Select a cell to inspect its outcome.")}><MatrixGrid matrix={data.confusion_matrix} /></Panel>
          <Panel title={t("Detection by attack family")} description={t("CIC-IDS2017 Friday afternoon holdout.")}>
            <label className="field inline-field">{t("Display")}<select value={distribution} onChange={event => setDistribution(event.target.value)}><option value="count">{t("Detected / observed")}</option><option value="recall">{t("Recall")}</option></select></label>
            <BarList magnitude={distribution === "recall" ? 1 : Math.max(...Object.values(data.family_diagnostics).map(row => row.total))}
              rows={Object.entries(data.family_diagnostics).map(([key, row]) => ({ label: key === "ddos" ? "DDoS" : "PortScan",
                value: distribution === "recall" ? row.recall : row.tp,
                display: distribution === "recall" ? percent(row.recall) : `${number(row.tp)} / ${number(row.total)}` }))} />
          </Panel>
        </div>
        <Panel title={t("Ranking and operating-point metrics")}>
          <dl className="facts"><dt>{t("Average precision")}</dt><dd>{decimal(data.pr_auc)}</dd><dt>ROC-AUC</dt><dd>{decimal(data.roc_auc)}</dd><dt>MCC</dt><dd>{decimal(data.mcc)}</dd></dl>
        </Panel>
        <Panel title={t("Detection by capture time")} description={t("Historical TEST captures in 30-minute intervals. Times follow the source CSV clock. Select a window to inspect its confusion counts.")}>
          <Resource request={trend}>{buckets => <DetectionTrend buckets={buckets} />}</Resource>
        </Panel>
      </div>;
    }}</Resource>
  </>;
}

export function Methodology() {
  const { t } = useLocale();
  return <>
    <Heading title={t("Research methodology")} detail={t("Follow the path from benchmark acquisition to model interpretation.")} />
    <Architecture />
    <div className="split-grid spaced"><Panel title={t("Temporal evaluation")}><p>{t("Development runs use subdivisions of TRAIN. Final-refit metrics are evaluated on separate VAL and TEST captures. The proposed 1D-CNN was designated in the architecture before TEST evaluation.")}</p></Panel>
      <Panel title={t("Evidence and inference")}><p>{t("Flow fields are benchmark observations. Predictions, evidence digests, and incident groups are generated by the framework. SI-RC vector matches are hypotheses evaluated against a label-based proxy.")}</p></Panel></div>
  </>;
}

export function About() {
  const { t } = useLocale();
  return <>
    <Heading title={t("About the research")} detail={t(title)} />
    <div className="split-grid">
      <Panel title={t("Research profile")}><dl className="facts"><dt>{t("Researcher")}</dt><dd>{t("Sameerah Egla")}</dd><dt>{t("Program")}</dt><dd>{t("MSc in Cyber Security")}</dd>
        <dt>{t("Affiliation")}</dt><dd>{t("Department of Computer Science, College of Science, Northern Border University")}</dd>
        <dt>{t("Field")}</dt><dd>{t("Cybersecurity and digital forensics")}</dd><dt>{t("Technology")}</dt><dd>PyTorch, scikit-learn, XGBoost, SHAP, SQLite, FastAPI, Next.js</dd></dl></Panel>
      <Panel title={t("Contributions")}><ul className="objective-list"><li>{t("A benchmark-grounded comparison under temporal distribution shift.")}</li><li>{t("An evidence model linking detection outputs to source rows, preserved digests, and correlated timelines.")}</li><li>{t("A workflow for evidence-supported incident hypotheses and flow-level explanation.")}</li></ul></Panel>
      <Panel title={t("Scope and limitations")}><p>{t("Evaluation uses one labeled network-flow benchmark. Labels support incident-vector agreement checks. Exact vulnerabilities, credentials, intent, and causal chains remain UNKNOWN.")}</p><p>{t("Experimental digest checks cover stored canonical payloads. Legal admissibility and independent custody are outside scope.")}</p></Panel>
      <Panel title={t("References")}><ul className="references"><li><a href="https://www.unb.ca/cic/datasets/ids-2017.html">{t("Canadian Institute for Cybersecurity · CIC-IDS2017")}</a></li>
        <li><a href="https://arxiv.org/abs/1705.07874">{t("Lundberg and Lee · A Unified Approach to Interpreting Model Predictions")}</a></li>
        <li><a href="https://attack.mitre.org/techniques/T1498/">{t("MITRE ATT&CK · Network Denial of Service")}</a></li></ul></Panel>
    </div>
  </>;
}

const chapters = [
  { name: "Research question", route: "/about", text: "How can a network intrusion detection result become traceable evidence for an investigation?" },
  { name: "Architecture", route: "/methodology", text: "Follow the links from captured flows to detection, evidence preservation, incident correlation, and interpretation." },
  { name: "Historical pilot", route: "/detection", text: "The seed-42 1D-CNN pilot combines high precision with low recall at the frozen 0.70 threshold." },
  { name: "Forensic investigation", route: "/incidents", text: "Inspect the reconstructed events underlying each incident and the uncertainty attached to every SI-RC hypothesis." },
  { name: "Model interpretation", route: "/explainability", text: "SHAP attributes a model logit to input features. The feature rankings help explain the detector’s behavior." },
];

export function PresentationPage() {
  const { dir, t } = useLocale();
  const [step, setStep] = useState(0);
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  const frame = useRef<HTMLDivElement>(null);
  const summary = useResearch("presentation-summary", research.summary);
  const chapter = chapters[step];
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, select, textarea, [contenteditable]")) return;
      if (event.key === (dir === "rtl" ? "ArrowLeft" : "ArrowRight")) setStep(value => Math.min(value + 1, chapters.length - 1));
      if (event.key === (dir === "rtl" ? "ArrowRight" : "ArrowLeft")) setStep(value => Math.max(value - 1, 0));
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [dir]);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (frame.current?.requestFullscreen) await frame.current.requestFullscreen();
      else setFullscreenMessage("Fullscreen is unavailable in this browser.");
    } catch {
      setFullscreenMessage("Fullscreen is unavailable in this browser.");
    }
  }
  return <div ref={frame} className="presentation-frame">
    <header><Link href="/" className="button">{t("Exit presentation")}</Link><span className="mode"><span />{DEMO ? t("Static demonstration") : t("Local API mode")}</span>
      <div className="top-actions"><LanguageSwitch /><button type="button" className="button" onClick={fullscreen}><Maximize size={16} />{t("Toggle fullscreen")}</button></div></header>
    {fullscreenMessage && <p className="notice" role="status">{t(fullscreenMessage)}</p>}
    <section className="slide" aria-live="polite" key={chapter.name}>
      <h1>{t(chapter.name)}</h1><p>{t(chapter.text)}</p>
      {step === 0 && <p className="paper-title">{t(title)}</p>}
      {step === 1 && <Architecture compact />}
      {step === 2 && <Resource request={summary}>{data => <PilotStats summary={data} />}</Resource>}
      {step === 3 && <Panel title={t("Evidence to hypothesis")}><p>{t("Frozen pilot · five incidents. One attack-supported cluster and four benign-only clusters.")}</p><p>{t("Observed capture fields → model prediction → incident grouping → provisional SI-RC.")}</p></Panel>}
      {step === 4 && <Panel title={t("Explainability workflow")}><p>{t("Compare cohort-level feature ranks, then select a representative flow to inspect positive and negative logit contributions.")}</p></Panel>}
      <Link href={chapter.route} className="text-link">{t("Open research module")}{" "}<ArrowUpRight className="directional" size={16} /></Link>
    </section>
    <footer><button className="button" disabled={step === 0} onClick={() => setStep(step - 1)}>{t("Previous")}</button>
      <div className="chapter-list">{chapters.map((entry, index) => <button type="button" className="icon-button" key={entry.name}
        aria-current={step === index ? "step" : undefined} aria-label={t(entry.name)} title={t(entry.name)} onClick={() => setStep(index)}>{index + 1}</button>)}</div>
      <button className="button primary" disabled={step === chapters.length - 1} onClick={() => setStep(step + 1)}>{t("Next")}</button></footer>
  </div>;
}
