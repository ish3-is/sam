"use client";

import { useLocale } from "@/lib/locale";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { type Matrix, type useResearch } from "@/lib/research";

export const number = (value: number | undefined) => value === undefined ? "Unavailable" : value.toLocaleString("en-US");
export const decimal = (value: number | undefined | null, digits = 4) => value == null ? "Unavailable" : value.toLocaleString("en-US", { maximumFractionDigits: digits });
export const percent = (value: number | undefined, digits = 2) => value === undefined ? "Unavailable" : `${(value * 100).toFixed(digits)}%`;
export const known = (value: string | number | undefined | null) => value === undefined || value === null || value === "" ? "UNKNOWN" : value;
export const observed = (value?: string) => value?.toUpperCase() === "BENIGN" ? "Benign" : known(value);

export function metricRatio(numerator: number, denominator: number) {
  return denominator ? numerator / denominator : undefined;
}

export function Heading({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{detail}</p></div>{action}</div>;
}

export function Panel({ title, description, children, className = "" }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}><h2>{title}</h2>{description && <p className="panel-description">{description}</p>}{children}</section>;
}

export function Resource<T>({ request, children }: { request: ReturnType<typeof useResearch<T>>; children: (data: T) => ReactNode }) {
  const { t, language } = useLocale();
  if (request.result.status === "ready") return children(request.result.data);
  if (request.result.status === "error") return <div className="notice error" role="alert"><div><strong>{t("Unable to load research data")}</strong><p>{language === "en" ? request.result.message : (() => {
    const status = /^The data source returned HTTP (\d+)\.$/.exec(request.result.message)?.[1];
    return status ? t("The data source returned HTTP {status}.", { status }) : t("No data source response was received.");
  })()}</p></div><button className="button" onClick={request.retry}>{t("Retry")}</button></div>;
  return <div className="loading" role="status" aria-label={t("Loading research data")}><span /><span /><span /></div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty" role="status">{children}</p>;
}

export function LoadingWorkspace() {
  const { t } = useLocale();
  return <div className="loading" role="status" aria-label={t("Loading workspace")}><span /><span /><span /></div>;
}

export function Stat({ value, label, context, tone }: { value: ReactNode; label: string; context?: string; tone?: string }) {
  const { t } = useLocale();
  return <div className={`stat ${tone ?? ""}`}><span>{label}</span><strong>{typeof value === "string" ? t(value) : value}</strong>{context && <small>{context}</small>}</div>;
}

export function BarList({ rows, magnitude, onSelect, selected }: {
  rows: { label: string; value: number; display: string }[]; magnitude?: number; onSelect?: (label: string) => void; selected?: string;
}) {
  const { t } = useLocale();
  const [focused, setFocused] = useState("");
  const max = magnitude ?? Math.max(0, ...rows.map(row => Math.abs(row.value)));
  if (!rows.length) return <Empty>{t("No chart data is available for this selection.")}</Empty>;
  return <ul className="bar-list">{rows.map(({ label, value, display }) => {
    const current = (onSelect ? selected : focused) === label;
    return <li key={label}><button type="button" className={`bar-row ${current ? "bar-selected" : ""}`}
      aria-pressed={current} onClick={() => onSelect ? onSelect(label) : setFocused(current ? "" : label)}>
      <span>{t(label)}</span><span className="bar-track" aria-hidden="true"><i className={value < 0 ? "negative" : ""} style={{ width: `${max ? Math.min(100, Math.abs(value) * 100 / max) : 0}%` }} /></span><strong><bdi dir="auto">{t(display)}</bdi></strong>
      <span className="chart-tooltip" role="tooltip">{t(label)} · <bdi>{t(display)}</bdi></span>
    </button></li>;
  })}</ul>;
}

export function MatrixGrid({ matrix }: { matrix: Matrix }) {
  const { t } = useLocale();
  const [selection, setSelection] = useState<keyof Matrix>("tp");
  const labels = { tp: "True positives", fn: "Missed attacks", fp: "False positives", tn: "True negatives" };
  return <div className="matrix">
    <div aria-hidden="true" /><span>{t("Pred. attack")}</span><span>{t("Pred. benign")}</span>
    <span>{t("Actual attack")}</span>{(["tp", "fn"] as const).map(key => <button key={key} className={`matrix-${key}`} aria-pressed={selection === key} onClick={() => setSelection(key)} aria-label={`${t(labels[key])} ${number(matrix[key])}`}>{number(matrix[key])}</button>)}
    <span>{t("Actual benign")}</span>{(["fp", "tn"] as const).map(key => <button key={key} className={`matrix-${key}`} aria-pressed={selection === key} onClick={() => setSelection(key)} aria-label={`${t(labels[key])} ${number(matrix[key])}`}>{number(matrix[key])}</button>)}
    <p className="matrix-caption" aria-live="polite">{t(labels[selection])} · {number(matrix[selection])}</p>
  </div>;
}

export function Pagination({ page, total, size, onPage }: { page: number; total: number; size: number; onPage: (page: number) => void }) {
  const { t } = useLocale();
  const last = Math.max(1, Math.ceil(total / size));
  return <div className="pagination">
    <span>{total ? t("{first}–{last} of {total}", { first: number((page - 1) * size + 1), last: number(Math.min(page * size, total)), total: number(total) }) : t("0 results")}</span>
    <div><button className="icon-button" aria-label={t("Previous page")} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="directional" size={18} /></button>
      <bdi dir="ltr">{page} / {last}</bdi>
      <button className="icon-button" aria-label={t("Next page")} disabled={page >= last} onClick={() => onPage(page + 1)}><ChevronRight className="directional" size={18} /></button></div>
  </div>;
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} aria-labelledby="detail-title" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="dialog-inner"><div className="dialog-head"><h2 id="detail-title">{title}</h2><button className="icon-button" aria-label={t("Close details")} onClick={onClose}><X size={20} /></button></div>{children}</div>
  </dialog>;
}
