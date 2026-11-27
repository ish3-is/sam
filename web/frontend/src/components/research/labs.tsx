"use client";

import { useLocale } from "@/lib/locale";

import { ResearchLink as Link } from "./link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { research, useResearch, type Metric, type Run } from "@/lib/research";
import { BarList, Empty, Heading, MatrixGrid, Panel, Resource, Stat, decimal, number, percent } from "./shared";

const modelNames: Record<string, string> = {
  logistic_regression: "Logistic Regression", random_forest: "Random Forest", xgboost: "XGBoost",
  mlp: "MLP", "1d_cnn": "1D-CNN", cnn_lstm: "CNN-LSTM",
};
const metricNames: Record<Metric, string> = {
  precision: "Precision", recall: "Recall", f1: "F1 score", roc_auc: "ROC-AUC",
  pr_auc: "Average precision", mcc: "MCC", fpr: "False positive rate",
};
const metricKeys = Object.keys(metricNames) as Metric[];
const seeds = [42, 123, 2026];
const cohortLabels = { global: "Predicted positive", ddos: "DDoS true positive", benign_fp: "Benign false positive" };

function metricValue(metric: Metric, value: number | undefined) {
  return metric === "fpr" ? percent(value, 4) : decimal(value);
}

function aggregate(runs: Run[], split: "test" | "val", metric: Metric) {
  const values = runs.flatMap(run => run[split][metric] == null ? [] : [run[split][metric]]);
  if (!values.length) return undefined;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const spread = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);
  return { mean, spread, n: values.length };
}

export function ModelsPage() {
  const { t } = useLocale();
  const request = useResearch("models", research.models);
  const [split, setSplit] = useState<"test" | "val">("test");
  const [seed, setSeed] = useState("all");
  const [metric, setMetric] = useState<Metric>("pr_auc");
  const [model, setModel] = useState("1d_cnn");
  const [matrixSeed, setMatrixSeed] = useState(42);
  return <>
    <Heading title={t("Model evaluation lab")} detail={t("Historical binary comparison · six architectures · three seeds · archived final-refit results.")}
      action={<Link className="button" href="/detection">{t("Open integration pilot")}</Link>} />
    <Resource request={request}>{runs => {
      const relevant = runs.filter(run => seed === "all" || run.seed === Number(seed));
      const selectedRun = runs.find(run => run.model === model && run.seed === (seed === "all" ? matrixSeed : Number(seed)));
      return <div className="stack">
        <div className="notice"><div><strong>{t("{count} completed runs", { count: number(runs.length) })}</strong><p>{t("Thresholds were chosen during development. Average precision is stored as PR-AUC in the training artifact. External dataset validation is unavailable.")}</p></div></div>
        <Panel title={t("Comparison across models")} description={seed === "all" ? t("Mean ± population standard deviation across available seeds.") : t("One archived run per model for the selected seed.")}>
          <div className="filters">
            <label className="field">{t("Holdout")}<select value={split} onChange={event => setSplit(event.target.value as "test" | "val")}><option value="test">{t("TEST")}</option><option value="val">{t("VAL")}</option></select></label>
            <label className="field">{t("Random seed")}<select value={seed} onChange={event => setSeed(event.target.value)}><option value="all">{t("All seeds")}</option>{seeds.map(value => <option key={value}>{value}</option>)}</select></label>
            <label className="field">{t("Chart metric")}<select value={metric} onChange={event => setMetric(event.target.value as Metric)}>{metricKeys.map(key => <option key={key} value={key}>{t(metricNames[key])}</option>)}</select></label>
          </div>
          <BarList selected={modelNames[model]} onSelect={label => setModel(Object.keys(modelNames).find(key => modelNames[key] === label) ?? model)}
            rows={Object.entries(modelNames).flatMap(([key, label]) => {
              const result = aggregate(relevant.filter(run => run.model === key), split, metric);
              return result ? [{ label, value: result.mean, display: metricValue(metric, result.mean) }] : [];
            })} />
          <p className="muted">{t("Bar length uses the largest absolute value in the selected view. Violet indicates a negative value.")}</p>
        </Panel>
        <Panel title={t("Metric table")}>
          <div className="table-scroll" tabIndex={0} aria-label={t("Model metrics")}><table><thead><tr><th scope="col">{t("Model")}</th>{metricKeys.map(key => <th scope="col" key={key}>{t(metricNames[key])}</th>)}</tr></thead>
            <tbody>{Object.entries(modelNames).map(([key, name]) => <tr key={key}>
              <th scope="row"><button className="table-link" onClick={() => setModel(key)} aria-pressed={key === model}>{name}</button></th>
              {metricKeys.map(metric => {
                const result = aggregate(relevant.filter(run => run.model === key), split, metric);
                return <td key={metric}>{result ? <>{t(metricValue(metric, result.mean))}{seed === "all" && result.n > 1 && <small className="spread">± {metricValue(metric, result.spread)}</small>}</> : t("Unavailable")}</td>;
              })}
            </tr>)}</tbody></table></div>
        </Panel>
        <Panel title={t("{model} · {split} confusion matrix", { model: modelNames[model], split: t(split.toUpperCase()) })}>
          <div className="filters">
            <label className="field">{t("Model")}<select value={model} onChange={event => setModel(event.target.value)}>{Object.entries(modelNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
            {seed === "all" && <label className="field">{t("Matrix seed")}<select value={matrixSeed} onChange={event => setMatrixSeed(Number(event.target.value))}>{seeds.map(value => <option key={value}>{value}</option>)}</select></label>}
          </div>
          {selectedRun ? <div className="split-grid">
            <MatrixGrid matrix={selectedRun[split]} /><dl className="facts"><dt>{t("Status")}</dt><dd>{t("Completed · historical")}</dd><dt>{t("Random seed")}</dt><dd>{selectedRun.seed}</dd>
              <dt>{t("Development threshold")}</dt><dd>{decimal(selectedRun.threshold)}</dd><dt>{t("Development best epoch")}</dt><dd>{selectedRun.epoch ?? t("Unavailable")}</dd>
              <dt>{t("Source")}</dt><dd className="mono">model_phase_results.json</dd></dl>
          </div> : <Empty>{t("This run is unavailable in the archive.")}</Empty>}
        </Panel>
        <Panel title={t("Evaluation scope")}>
          <dl className="facts"><dt>{t("Implemented")}</dt><dd>{t("Binary BENIGN versus ATTACK evaluation and forensic integration")}</dd>
            <dt>{t("Historical")}</dt><dd>{t("Completed VAL and TEST runs across seeds 42, 123 and 2026")}</dd>
            <dt>{t("Proposed extension")}</dt><dd>{t("Multiclass classification")}</dd>
            <dt>{t("Unavailable")}</dt><dd>{t("Multiclass metrics and external dataset validation")}</dd></dl>
        </Panel>
      </div>;
    }}</Resource>
  </>;
}

export function XaiPage() {
  const { t } = useLocale();
  const params = useSearchParams();
  const [cohort, setCohort] = useState<"global" | "ddos" | "benign_fp">("global");
  const [feature, setFeature] = useState("");
  const [draft, setDraft] = useState(params.get("evidence") ?? "");
  const [id, setId] = useState(params.get("evidence") ?? "");
  const request = useResearch(`xai-${cohort}`, () => research.xai(cohort));
  const prediction = useResearch(`xai-local-${id}`, () => id ? research.xaiDetail(id) : Promise.resolve(null));
  return <>
    <Heading title={t("Explainable AI lab")} detail={t("Archived SHAP explanations for the seed-42 1D-CNN. Signed contributions describe changes to logit output.")} />
    <Resource request={request}>{data => {
      const rows = data.cohort.top_15_features ?? data.cohort.top_10_features ?? [];
      const selected = rows.find(row => row.feature === feature) ?? rows[0];
      return <div className="stack">
        <div className="split-grid">
          <Panel title={t("Feature importance")} description={t("Mean absolute SHAP · {count} flows · {explainer}", { count: number(data.cohort.sample_size), explainer: data.metadata.explainer })}>
            <label className="field inline-field">{t("Cohort")}<select value={cohort} onChange={event => setCohort(event.target.value as typeof cohort)}>
              {Object.entries(cohortLabels).map(([key, label]) => <option value={key} key={key}>{t(label)}</option>)}</select></label>
            <BarList selected={selected?.feature} onSelect={setFeature} rows={rows.map(row => ({ label: row.feature, value: row.mean_abs_shap, display: decimal(row.mean_abs_shap, 3) }))} />
          </Panel>
          <div className="stack">
            <Panel title={t("Selected feature")}>{selected ? <><h3>{t(selected.feature)}</h3><p>{t("Rank {rank} in the selected cohort. Mean absolute contribution: {value} logit units.", { rank: rows.indexOf(selected) + 1, value: decimal(selected.mean_abs_shap, 3) })}</p>
              <dl className="facts">{Object.entries(data.cohorts).map(([key, archive]) => {
                const value = (archive.top_15_features ?? archive.top_10_features)?.find(row => row.feature === selected.feature);
                return <div className="facts-row" key={key}><dt>{t(cohortLabels[key as keyof typeof cohortLabels])}</dt><dd>{value ? decimal(value.mean_abs_shap, 3) : t("Outside published ranks")}</dd></div>;
              })}</dl>
              <Link className="text-link" href={`/dataset/?feature=${encodeURIComponent(selected.feature)}`}>{t("Inspect dataset feature")}</Link></> : <Empty>{t("No ranked features are available.")}</Empty>}</Panel>
            <Panel title={t("Explanation checks")}>
              <dl className="facts"><dt>{t("Background rows")}</dt><dd>{number(data.metadata.background_samples)} · TRAIN</dd><dt>{t("Detector seed")}</dt><dd>{data.metadata.seed}</dd>
                <dt>{t("Historical rerun consistency")}</dt><dd>{t("100% top-10 ranking agreement")}</dd><dt>{t("Masking proxy")}</dt><dd>{t("4.88× mean logit drop · five DDoS true positives")}</dd></dl>
              <p className="muted">{t("Source · xai_report.md. The masking check measures model response to perturbation.")}</p>
            </Panel>
          </div>
        </div>
        <Panel title={t("Individual flow explanation")} description={t("Choose a precomputed representative or look up an evidence ID.")}>
          <div className="filters">
            <label className="field">{t("Representative flow")}<select value={data.examples.some(([key]) => key === id) ? id : ""} onChange={event => { setId(event.target.value); setDraft(event.target.value); }}>
              <option value="">{t("Choose a flow")}</option>{data.examples.map(([key, example]) => <option key={key} value={key}>{key} · {t(example.representative.replaceAll("_", " "))}</option>)}</select></label>
            <form className="search-form" onSubmit={event => { event.preventDefault(); setId(draft.trim().toUpperCase()); }}>
              <label className="field">{t("Evidence ID")}<input dir="ltr" value={draft} onChange={event => setDraft(event.target.value)} placeholder="EVT-000001" /></label><button className="button">{t("Look up")}</button>
            </form>
          </div>
          {id ? <Resource request={prediction}>{flow => flow ? <>
            <p>{t("{id} · source row {row} · model output {output} · predicted ATTACK at threshold 0.70.", { id, row: number(flow.sample_index), output: percent(flow.prediction) })}</p>
            <BarList rows={[...flow.top_positive, ...flow.top_negative].map(row => ({ label: row.feature, value: row.shap_value,
              display: `${row.shap_value > 0 ? "+" : ""}${decimal(row.shap_value, 3)}` }))} />
            <p className="muted">{t("Cyan increases the model logit. Violet decreases it. The chart shows the stored top positive and negative contributions.")}</p>
            <Link className="text-link" href={`/evidence/?id=${encodeURIComponent(id)}`}>{t("Open evidence record")}</Link>
          </> : <Empty>{t("No precomputed SHAP explanation is available for {id}.", { id })}</Empty>}</Resource> : <Empty>{t("Select a representative to inspect a stored explanation.")}</Empty>}
        </Panel>
      </div>;
    }}</Resource>
  </>;
}

export function DatasetPage() {
  const { t } = useLocale();
  const params = useSearchParams();
  const request = useResearch("dataset", research.dataset);
  const [split, setSplit] = useState("test");
  const [distribution, setDistribution] = useState("family");
  const [feature, setFeature] = useState(params.get("feature") ?? "Flow Duration");
  const [query, setQuery] = useState("");
  const [file, setFile] = useState("");
  return <>
    <Heading title={t("Dataset explorer")} detail={t("CIC-IDS2017 · data-quality audit, temporal partitions, capture metadata, and aggregate feature statistics.")} />
    <Resource request={request}>{data => {
      const classes = distribution === "family" ? data.class_distribution_multiclass[split]
        : Object.fromEntries(Object.entries(data.class_distribution_binary[split]).map(([key, value]) => [key === "0" ? t("Benign") : t("Attack"), value]));
      const search = query.trim().toLowerCase();
      const names = data.model_features.filter(name => name.toLowerCase().includes(search) || t(name).toLowerCase().includes(search));
      const current = data.feature_statistics[feature];
      return <div className="stack">
        <div className="stats"><Stat label={t("Raw rows")} value={number(data.rows_before_cleaning)} /><Stat label={t("Clean rows")} value={number(data.rows_after_cleaning)} tone="cyan" />
          <Stat label={t("Capture CSVs")} value={number(data.files.length)} /><Stat label={t("Model features")} value={number(data.model_features.length)} tone="violet" /></div>
        <div className="split-grid">
          <Panel title={t("Temporal partitions")}>
            <div className="segments" aria-label={t("Dataset partition")}>{Object.keys(data.split_counts).map(key => <button key={key} aria-pressed={split === key} onClick={() => setSplit(key)}>{t(key.toUpperCase())}</button>)}</div>
            <p>{t("{count} cleaned rows · {period}", { count: number(data.split_counts[split]), period: split === "train" ? t("Monday through Thursday morning") : split === "val" ? t("Thursday afternoon and Friday morning") : t("Friday afternoon") })}</p>
            <label className="field inline-field">{t("Class view")}<select value={distribution} onChange={event => setDistribution(event.target.value)}><option value="family">{t("Attack family")}</option><option value="binary">{t("Binary class")}</option></select></label>
            <BarList rows={Object.entries(classes).map(([label, count]) => ({ label, value: count, display: number(count) }))} />
          </Panel>
          <Panel title={t("Data quality and preprocessing")}>
            <dl className="facts"><dt>{t("NaN / infinite rows removed")}</dt><dd>{number(data.n_nan_inf_removed)}</dd><dt>{t("Duplicates removed")}</dt><dd>{number(data.n_duplicates_removed)}</dd>
              <dt>{t("Missing labels removed")}</dt><dd>{number(data.n_nan_label_rows_removed)}</dd><dt>{t("Scaling and encoding")}</dt><dd>{t("Fit on TRAIN only")}</dd>
              <dt>{t("Evidence-only columns")}</dt><dd>{t("Flow ID, source IP, destination IP, timestamp")}</dd><dt>{t("TEST use")}</dt><dd>{t("Frozen temporal evaluation")}</dd></dl>
            <p className="muted">{t("Counts and validation metadata come from the data phase audit.")}</p>
          </Panel>
        </div>
        <div className="split-grid">
          <Panel title={t("Feature explorer")} description={t("Descriptive statistics use finite, unscaled values from the first 256 rows of each source CSV.")}>
            <div className="filters"><label className="field">{t("Filter feature names")}<input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Packet, flow, flag…")} /></label>
              <label className="field">{t("Feature")}<select value={names.includes(feature) ? feature : ""} onChange={event => setFeature(event.target.value)}>
                <option value="">{t("Choose a feature")}</option>{names.map(name => <option key={name} value={name}>{t(name)}</option>)}</select></label></div>
            {current && names.includes(feature) ? <dl className="facts"><dt>{t("Feature")}</dt><dd>{t(feature)}</dd><dt>{t("Finite rows")}</dt><dd>{number(current.n)}</dd>
              <dt>{t("Mean")}</dt><dd>{decimal(current.mean)}</dd><dt>{t("Sample standard deviation")}</dt><dd>{t(decimal(current.std))}</dd><dt>{t("Range")}</dt><dd>{t("{min} to {max}", { min: decimal(current.min), max: decimal(current.max) })}</dd></dl>
              : <Empty>{names.length ? t("Choose a model feature to see its available statistics.") : t("No features match the current filter.")}</Empty>}
            {feature === "Protocol" && names.includes(feature) && <p className="muted">{t("Raw protocol values are categorical IP protocol identifiers. Their numeric summaries describe the sampled codes.")}</p>}
          </Panel>
          <Panel title={t("Capture CSV inventory")} description={t("Recorded schema width, raw row count, and digest for each input file.")}>
            <label className="field">{t("Capture")}<select value={file || data.files[0]?.name || ""} onChange={event => setFile(event.target.value)}>
              {data.files.map(row => <option key={row.name} dir="ltr">{row.name}</option>)}</select></label>
            {data.files.filter(row => row.name === (file || data.files[0]?.name)).map(row => <div key={row.name}><dl className="facts"><dt>{t("Capture day")}</dt><dd>{t(row.logical_day)}</dd>
              <dt>{t("Rows")}</dt><dd>{number(row.n_rows_raw)}</dd><dt>{t("Columns")}</dt><dd>{row.n_cols}</dd></dl><code className="hash" dir="ltr">{row.sha256}</code></div>)}
          </Panel>
        </div>
      </div>;
    }}</Resource>
  </>;
}
