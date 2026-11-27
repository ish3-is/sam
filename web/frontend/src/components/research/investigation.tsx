"use client";

import { useLocale } from "@/lib/locale";

import { ResearchLink as Link } from "./link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Fingerprint, Search, ShieldCheck } from "lucide-react";
import { DEMO, research, useResearch, type Bucket, type Evidence, type Hypothesis, type Integrity, type Incident, type Sort } from "@/lib/research";
import { Dialog, Empty, Heading, Panel, Pagination, Resource, Stat, known, number, observed, percent } from "./shared";

function Endpoint({ value }: { value?: string }) {
  const { t } = useLocale();
  const alias = /^Endpoint (\d+)$/.exec(value ?? "");
  return <bdi dir={value && !alias && value !== "UNKNOWN" ? "ltr" : "auto"}>{alias ? t("Endpoint {id}", { id: alias[1] }) : t(String(known(value)))}</bdi>;
}

function EvidenceRecord({ id, onSelect }: { id: string; onSelect: (id: string) => void }) {
  const { t } = useLocale();
  const request = useResearch(`evidence-${id}`, () => research.evidenceDetail(id));
  const [verification, setVerification] = useState<Integrity | "pending" | "error">();
  async function verify() {
    setVerification("pending");
    try { setVerification(await research.integrity(id)); } catch { setVerification("error"); }
  }
  return <Resource request={request}>{row => <>
    <dl className="facts">
      <dt>{t("Source reference")}</dt><dd>{t("{source} · row {row}", { source: t(String(known(row.source_dataset))), row: t(String(known(row.source_row_id))) })}</dd>
      <dt>{t("Captured at")}</dt><dd><bdi dir={row.timestamp ? "ltr" : "auto"}>{t(String(known(row.timestamp)))}</bdi></dd>
      <dt>{t("Source endpoint")}</dt><dd><Endpoint value={row.source_ip} />{row.source_port != null && t(" · port {port}", { port: row.source_port })}</dd>
      <dt>{t("Destination endpoint")}</dt><dd><Endpoint value={row.destination_ip} />{row.destination_port != null && t(" · port {port}", { port: row.destination_port })}</dd>
      <dt>{t("IP protocol number")}</dt><dd>{t(String(known(row.protocol)))}</dd>
      <dt>{t("Observed benchmark label")}</dt><dd>{t(String(observed(row.observed_label ?? row.detected_attack)))}</dd>
      <dt>{t("Model prediction")}</dt><dd>{t("{prediction} · score {score}", { prediction: t(String(known(row.predicted_class))), score: t(percent(row.confidence)) })}</dd>
      <dt>{t("Model version")}</dt><dd className="mono"><bdi>{t(String(known(row.model_version)))}</bdi></dd>
      <dt>{t("Detection run reference")}</dt><dd className="mono"><bdi>{t(String(known(row.detection_reference)))}</bdi></dd>
    </dl>
    <h3>{t("Stored SHA-256 digest")}</h3><code className="hash"><bdi>{t(String(known(row.evidence_hash)))}</bdi></code>
    <h3>{t("Predecessor digest")}</h3><code className="hash"><bdi>{row.previous_evidence_hash ?? t("No predecessor recorded")}</bdi></code>
    <div className="detail-links">
      {row.previous_evidence_id && <button className="button" onClick={() => onSelect(row.previous_evidence_id!)}>{t("Inspect")}{" "}{row.previous_evidence_id}</button>}
      {row.incident_id && <Link className="button" href={`/timeline/${row.incident_id}`}>{t("Open")}{" "}{row.incident_id}</Link>}
      <Link className="button" href={`/explainability/?evidence=${encodeURIComponent(id)}`}>{t("Look up SHAP explanation")}{" "}<ArrowUpRight className="directional" size={15} /></Link>
    </div>
    {DEMO ? <p className="notice">{t("Static snapshot. The digest comes from the original canonical flow. Recalculation requires the local raw artifact.")}</p>
      : <div className="verify-row"><button className="button primary" disabled={verification === "pending"} onClick={verify}><ShieldCheck size={16} />
        {verification === "pending" ? t("Checking…") : t("Recompute SHA-256")}</button>
        <span role="status">{verification === "error" ? t("Verification request failed. Retry the check.")
          : verification === "pending" ? t("Reading canonical flow") : verification?.status === "match" ? t("Match · stored canonical flow")
          : verification?.status === "mismatch" ? t("Mismatch · computed digest differs") : verification?.status === "unavailable" ? t("Canonical flow unavailable") : t("Digest check pending")}</span>
      </div>}
    <p className="muted">{t("A match covers the canonical payload for this record. The predecessor link records experimental provenance.")}</p>
  </>}</Resource>;
}

function EvidenceDialog({ id, setId }: { id: string; setId: (id: string) => void }) {
  const { t } = useLocale();
  return <Dialog title={t("Evidence {id}", { id })} onClose={() => setId("")}><EvidenceRecord key={id} id={id} onSelect={setId} /></Dialog>;
}

function RecordTable({ rows, open, timeline }: { rows: Evidence[]; open: (id: string) => void; timeline?: boolean }) {
  const { t } = useLocale();
  return <div className="table-scroll" tabIndex={0} aria-label={timeline ? t("Timeline events") : t("Evidence records")}><table>
    <thead><tr><th scope="col">{t("Evidence ID")}</th><th scope="col">{t("Capture timestamp")}</th><th scope="col">{t("Observed label")}</th><th scope="col">{t("Prediction")}</th><th scope="col">{t("Model score")}</th><th scope="col">{timeline ? t("Destination") : t("Incident")}</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.evidence_id}>
      <th scope="row"><button className="table-link mono" onClick={() => open(row.evidence_id)}><bdi dir="ltr">{row.evidence_id}</bdi><ArrowUpRight className="directional" size={14} /></button></th>
      <td><bdi dir={row.timestamp ? "ltr" : "auto"}>{t(String(known(row.timestamp)))}</bdi></td><td><span className={`tag ${row.observed_label === "DDoS" ? "tag-violet" : ""}`}>{t(String(observed(row.observed_label ?? row.detected_attack)))}</span></td>
      <td>{t(String(known(row.predicted_class)))}</td><td><bdi>{t(percent(row.confidence))}</bdi></td><td className="mono"><Endpoint value={timeline ? row.destination_ip : row.incident_id} /></td>
    </tr>)}</tbody>
  </table></div>;
}

export function EvidencePage() {
  const { t } = useLocale();
  const params = useSearchParams();
  const [id, setId] = useState(params.get("id") ?? "");
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [label, setLabel] = useState("");
  const [sort, setSort] = useState<Sort>("id");
  const [page, setPage] = useState(1);
  const size = 10;
  const request = useResearch(JSON.stringify(["evidence", page, search, label, sort]), () => research.evidence(page, size, search, label, sort));
  return <>
    <Heading title={t("Digital forensics center")} detail={DEMO ? t("Sanitized examples from the FINAL_REPAIRED evidence store. Endpoint aliases replace addresses in this export.") : t("Search the SQLite evidence archive generated by the historical FINAL_REPAIRED integration pilot.")}
      action={<Link className="button" href="/provenance"><Fingerprint size={17} />{t("Pipeline provenance")}</Link>} />
    <Panel title={t("Evidence registry")}>
      <div className="filters">
        <form className="search-form" onSubmit={event => { event.preventDefault(); setSearch(draft.trim()); setPage(1); }}>
          <label className="field">{t("Search evidence")}<div className="search-box"><Search size={16} /><input placeholder={t("ID, endpoint or label")} value={draft} onChange={event => setDraft(event.target.value)} /></div></label>
          <button className="button">{t("Search")}</button>
          {search && <button type="button" className="button" onClick={() => { setDraft(""); setSearch(""); setPage(1); }}>{t("Clear")}</button>}
        </form>
        <label className="field">{t("Observed class")}<select value={label} onChange={event => { setLabel(event.target.value); setPage(1); }}><option value="">{t("All classes")}</option><option>DDoS</option><option value="BENIGN">{t("Benign")}</option></select></label>
        <label className="field">{t("Sort by")}<select value={sort} onChange={event => { setSort(event.target.value as Sort); setPage(1); }}><option value="id">{t("ID ascending")}</option><option value="newest">{t("ID descending")}</option><option value="confidence">{t("Model score")}</option></select></label>
      </div>
      <Resource request={request}>{data => <>{data.rows.length ? <RecordTable rows={data.rows} open={setId} /> : <Empty>{t("No evidence matches the current search and class filter.")}</Empty>}
        <Pagination page={page} total={data.total} size={size} onPage={setPage} /></>}</Resource>
    </Panel>
    {id && <EvidenceDialog id={id} setId={setId} />}
  </>;
}

export function ProvenancePage() {
  const { t } = useLocale();
  const request = useResearch("provenance", research.provenance);
  return <>
    <Heading title={t("Pipeline provenance")} detail={t("Artifact lineage and historical audit status for the FINAL_REPAIRED integration run.")} action={<Link className="button" href="/evidence">{t("Open evidence registry")}</Link>} />
    <Resource request={request}>{data => <div className="split-grid">
      <Panel title={t("Artifact lineage")} description={t("Recorded consistency status · {status}", { status: t(data.overall_status) })}>
        <ol className="lineage">{data.pipeline.map(step => <li key={step.step}><strong>{t(step.step)}</strong><span className="mono"><bdi>{t(step.artifact)}</bdi></span></li>)}</ol>
      </Panel>
      <Panel title={t("Audit history")} description={t("This lineage reflects artifact consistency checks. Individual digests are checked from the local evidence detail view.")}>
        <ol className="lineage">{data.audit_history.map(entry => <li key={entry.step}><strong>{t(entry.artifact)}</strong><span>{t(entry.status)} · {entry.note && t(entry.note)}</span></li>)}</ol>
      </Panel>
    </div>}</Resource>
  </>;
}

function captureMinute(timestamp: string) {
  const [date, time] = timestamp.split(" ");
  const [month, day, year] = date.split("/").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  return Date.UTC(year, month - 1, day, hour, minute) / 1000;
}

function ActivityChart({ buckets, selected, onSelect, windowSeconds }: { buckets: Bucket[]; selected: string; onSelect: (minute: string) => void; windowSeconds: number }) {
  const { t } = useLocale();
  if (!buckets.length) return <Empty>{t("No capture timestamps are available.")}</Empty>;
  const peak = Math.max(...buckets.map(bucket => bucket.count), 1);
  const first = captureMinute(buckets[0].timestamp);
  const last = captureMinute(buckets[buckets.length - 1].timestamp);
  const span = Math.max(last - first, 60);
  const maxWidth = Math.min(7, 68 / buckets.length);
  const groups = buckets.filter((bucket, index) => index === 0 ||
    captureMinute(bucket.timestamp) - captureMinute(buckets[index - 1].timestamp) > windowSeconds).length;
  return <>
    <div className="activity-chart" aria-label={t("Historical evidence records by capture minute")}>
      {buckets.map((bucket, index) => {
        const offset = captureMinute(bucket.timestamp) - first;
        const previous = index > 0 ? captureMinute(buckets[index - 1].timestamp) : first;
        const newGroup = index > 0 && offset + first - previous > windowSeconds;
        return <button type="button" key={bucket.timestamp} aria-pressed={selected === bucket.timestamp}
          aria-label={t(newGroup ? "{time} · {count} events, start of visual group" : "{time} · {count} events", { time: bucket.timestamp, count: number(bucket.count) })}
          title={t("{time} · {count} events", { time: bucket.timestamp, count: number(bucket.count) })} className={newGroup ? "group-start" : ""}
          onClick={() => onSelect(selected === bucket.timestamp ? "" : bucket.timestamp)}
          style={{ insetInlineStart: `${4 + 89 * offset / span}%`, width: `${maxWidth}%`, height: `${Math.max(8, 90 * bucket.count / peak)}%` }} />;
      })}
    </div>
    <div className="chart-axis"><bdi dir="ltr">{buckets[0].timestamp}</bdi><bdi dir="ltr">{buckets[buckets.length - 1].timestamp}</bdi></div>
    <p className="muted" aria-live="polite">{t(groups === 1 ? "{count} visual group at the selected window" : "{count} visual groups at the selected window", { count: groups })}</p>
  </>;
}

function HypothesisPanel({ data }: { data: Hypothesis }) {
  const { t, language } = useLocale();
  return <Panel title={t("SI-RC hypothesis")} description={t("Rule-based interpretation · causal attribution remains UNKNOWN.")}>
    <h3>{t(String(known(data.inferred_attack_vector)))}</h3><p>{data.vector_inference_reason && t(data.vector_inference_reason)}</p>
    <dl className="facts">
      <dt>{t("Affected endpoint")}</dt><dd><Endpoint value={data.affected_asset} /></dd>
      <dt>{t("First evidence record")}</dt><dd className="mono"><bdi>{t(String(known(data.initial_event_evidence_id)))}</bdi></dd>
      <dt>{t("Supporting records")}</dt><dd>{t(number(data.support_count ?? data.supporting_evidence_ids?.length))}</dd>
      <dt>{t("Detection confidence summary")}</dt><dd>{t(String(known(data.confidence_level)))} · <bdi>{t(percent(data.confidence))}</bdi>{" "}{t("model score")}</dd>
    </dl>
    {!!data.uncertainty?.length && <p className="muted">{t("UNKNOWN")} · {data.uncertainty.map(value => language === "ar" ? t(value) : value.replaceAll("_", " ")).join(language === "ar" ? "، " : ", ")}</p>}
  </Panel>;
}

function IncidentDetail({ incident, startOn }: { incident: Incident; startOn: "timeline" | "hypothesis" }) {
  const { t } = useLocale();
  const id = incident.incident_id;
  const [tab, setTab] = useState(startOn);
  const [windowSeconds, setWindow] = useState(300);
  const [minute, setMinute] = useState("");
  const [label, setLabel] = useState("");
  const [page, setPage] = useState(1);
  const [record, setRecord] = useState("");
  const size = 10;
  const rows = useResearch(JSON.stringify([id, page, label, minute]), () => research.timeline(id, page, size, label, minute));
  const buckets = useResearch(`activity-${id}`, () => research.activity(id));
  const hypothesis = useResearch(`hypothesis-${id}`, () => research.hypothesis(id));
  return <div className="stack">
    <Panel title={id} description={t("Historical correlation result")}>
      <div className="stats compact-stats"><Stat label={t("Correlated events")} value={number(incident.event_count)} />
        <Stat label={t("Capture duration")} value={incident.duration_seconds == null ? t("UNKNOWN") : t("{seconds} s", { seconds: number(incident.duration_seconds) })} />
        <Stat label={t("Source endpoint")} value={<Endpoint value={incident.attacker_ip} />} /><Stat label={t("Destination endpoint")} value={<Endpoint value={incident.victim_ip} />} /></div>
    </Panel>
    <div className="segments" aria-label={t("Investigation view")}><button aria-pressed={tab === "timeline"} onClick={() => setTab("timeline")}>{t("Event timeline")}</button>
      <button aria-pressed={tab === "hypothesis"} onClick={() => setTab("hypothesis")}>{t("SI-RC hypothesis")}</button></div>
    {tab === "hypothesis" ? <Resource request={hypothesis}>{data => <HypothesisPanel data={data} />}</Resource> : <>
      <Panel title={t("Capture-time activity")} description={t("Full historical counts by minute. Select a bar to inspect matching events. Violet marks a gap larger than the selected display window.")}>
        <div className="filters"><label className="field">{t("Visual grouping window")}<select value={windowSeconds} onChange={event => setWindow(Number(event.target.value))}>
          <option value={0}>{t("By capture minute")}</option><option value={60}>{t("60 seconds")}</option><option value={180}>{t("180 seconds")}</option><option value={300}>{t("300 seconds")}</option><option value={600}>{t("600 seconds")}</option>
        </select></label>{minute && <button type="button" className="button" onClick={() => { setMinute(""); setPage(1); }}>{t("Clear minute filter")}</button>}</div>
        <Resource request={buckets}>{data => <ActivityChart buckets={data} selected={minute} windowSeconds={windowSeconds} onSelect={value => { setMinute(value); setPage(1); }} />}</Resource>
        <p className="muted">{t("Stored incident membership comes from the original 300-second correlation run.")}</p>
      </Panel>
      <Panel title={t("Ordered evidence events")} description={DEMO ? t("The first 24 events per incident are available in the public timeline sample.") : t("Inspect the underlying records in the stored incident timeline.")}>
        <div className="filters"><label className="field">{t("Observed label")}<select value={label} onChange={event => { setLabel(event.target.value); setPage(1); }}>
          <option value="">{t("All labels")}</option><option value="BENIGN">{t("Benign")}</option><option>DDoS</option></select></label>{minute && <span className="tag"><bdi dir="ltr">{minute}</bdi></span>}</div>
        <Resource request={rows}>{data => <>{data.rows.length ? <RecordTable timeline rows={data.rows} open={setRecord} /> : <Empty>{t("No available records match this minute and label.")}</Empty>}
          <Pagination page={page} size={size} total={data.total} onPage={setPage} /></>}</Resource>
      </Panel>
    </>}
    {record && <EvidenceDialog id={record} setId={setRecord} />}
  </div>;
}

export function IncidentsPage({ initialId, initialTab = "timeline" }: { initialId?: string; initialTab?: "timeline" | "hypothesis" }) {
  const { t } = useLocale();
  const request = useResearch("incidents", research.incidents);
  const [selected, setSelected] = useState(initialId ?? "");
  const [filter, setFilter] = useState("");
  return <>
    <Heading title={t("Incident investigation")} detail={t("Reconstruct the historical pilot timeline and inspect rule-based SI-RC findings.")} />
    <Resource request={request}>{data => {
      const cases = data.filter(row => !filter || row.evaluation_status === filter);
      const active = cases.find(row => row.incident_id === selected) ?? cases.reduce<Incident | undefined>((largest, row) => !largest || row.event_count > largest.event_count ? row : largest, undefined);
      return <div className="investigation-grid">
        <Panel title={t("Incident groups")}>
          <label className="field">{t("Benchmark support")}<select value={filter} onChange={event => setFilter(event.target.value)}><option value="">{t("All groups")}</option>
            <option value="ATTACK_SUPPORTED">{t("Attack-supported")}</option><option value="BENIGN_ONLY">{t("Benign-only")}</option></select></label>
          <div className="case-list">{cases.map(row => <button type="button" key={row.incident_id} aria-pressed={active?.incident_id === row.incident_id}
            onClick={() => setSelected(row.incident_id)}><strong className="mono"><bdi dir="ltr">{row.incident_id}</bdi></strong><span>{t("{count} events · {status}", { count: number(row.event_count), status: t(row.evaluation_status?.toLowerCase().replaceAll("_", "-") ?? "UNKNOWN") })}</span></button>)}</div>
        </Panel>
        {active ? <IncidentDetail key={active.incident_id} incident={active} startOn={initialTab} /> : <Empty>{t("No incidents match this group.")}</Empty>}
      </div>;
    }}</Resource>
  </>;
}
