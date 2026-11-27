"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize, Minimize, Pause, Play, ShieldCheck } from "lucide-react";
import { useLocale } from "@/lib/locale";
import { research, useResearch } from "@/lib/research";
import { ResearchLink as Link } from "./link";
import { title } from "./overview";
import { EvidenceScene, FrameworkScene, ModelsScene, OpeningNetwork, ReasoningScene, ResultsScene, ShapScene, TimelineScene, TrafficScene } from "./presentation-scenes";
import { Resource } from "./shared";
import { LanguageSwitch } from "./shell";

const chapters = [
  { id: "opening", name: "Opening", nav: "Opening", route: "/about", body: "A research defense on detection, evidence preservation, and incident reconstruction." },
  { id: "problem", name: "Research problem", nav: "Problem", route: "/about", body: "How can a network intrusion detection result become traceable evidence for an investigation?" },
  { id: "framework", name: "Proposed framework", nav: "Framework", route: "/methodology", body: "Follow the links from captured flows to detection, evidence preservation, incident correlation, and interpretation." },
  { id: "models", name: "Deep learning and baseline models", nav: "Models", route: "/models", body: "Compare six architectures across seeds 42, 123, and 2026 on frozen partitions." },
  { id: "evidence", name: "Forensic Evidence", nav: "Evidence", route: "/evidence", body: "Persist predictions with source-row references and observed flow metadata." },
  { id: "timeline", name: "Incident timeline", nav: "Timeline", route: "/incidents", body: "Inspect the reconstructed events underlying each incident and the uncertainty attached to every SI-RC hypothesis." },
  { id: "reasoning", name: "Root-Cause Analysis", nav: "SI-RC", route: "/si-rc", body: "Infer incident hypotheses from observable characteristics and report unsupported causal attributes as UNKNOWN." },
  { id: "shap", name: "SHAP explainability", nav: "SHAP", route: "/explainability", body: "SHAP attributes a model logit to input features. The feature rankings help explain the detector’s behavior." },
  { id: "results", name: "Results and conclusion", nav: "Results", route: "/detection", body: "The seed-42 1D-CNN pilot combines high precision with low recall at the frozen 0.70 threshold." },
] as const;

const archiveScenes = { models: ModelsScene, evidence: EvidenceScene, timeline: TimelineScene,
  reasoning: ReasoningScene, shap: ShapScene, results: ResultsScene };
const final = chapters.length - 1;
const dwell = 12_000;
const pad = (value: number) => String(value).padStart(2, "0");

export function DefensePresentation() {
  const { dir, t } = useLocale();
  const [{ index, direction }, setSlide] = useState({ index: 0, direction: 1 });
  const [autoplay, setAutoplay] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const request = useResearch("defense-archive", research.presentation);
  const chapter = chapters[index];
  const playing = autoplay && index > 0 && index < final;
  const Scene = chapter.id in archiveScenes ? archiveScenes[chapter.id as keyof typeof archiveScenes] : null;

  function move(next: number) {
    const activeInScene = stage.current?.contains(document.activeElement);
    const nextIndex = Math.min(final, Math.max(0, next));
    if (nextIndex === index) return;
    if (nextIndex === final || nextIndex === 0) setAutoplay(false);
    setSlide({ index: nextIndex, direction: nextIndex < index ? -1 : 1 });
    if (activeInScene) stage.current?.focus({ preventScroll: true });
    if (window.innerWidth <= 780 && stage.current && stage.current.getBoundingClientRect().top < 0) {
      stage.current.scrollIntoView({ block: "start" });
    }
  }

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest("input, select, textarea, [contenteditable]")) return;
      const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
      const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
      const next = event.key === back ? index - 1 : event.key === forward ? index + 1
        : event.key === "Home" ? 0 : event.key === "End" ? final
        : event.code === "Space" && !target?.closest("button, a, summary") ? index + 1 : null;
      if (next === null) return;
      event.preventDefault();
      move(next);
    }
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
    // move uses the current index and stable refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dir, index]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (index + 1 === final) setAutoplay(false);
      setSlide({ index: index + 1, direction: 1 });
    }, dwell);
    return () => window.clearTimeout(timer);
  }, [playing, index]);

  useEffect(() => {
    const onFull = () => setFullscreen(document.fullscreenElement === root.current);
    const onTab = () => { if (document.hidden) setAutoplay(false); };
    document.addEventListener("fullscreenchange", onFull);
    document.addEventListener("visibilitychange", onTab);
    return () => {
      document.removeEventListener("fullscreenchange", onFull);
      document.removeEventListener("visibilitychange", onTab);
    };
  }, []);

  async function toggleFullscreen() {
    setFullscreenError(false);
    try {
      if (document.fullscreenElement === root.current) await document.exitFullscreen();
      else if (root.current?.requestFullscreen) await root.current.requestFullscreen();
      else setFullscreenError(true);
    } catch { setFullscreenError(true); }
  }

  function toggleAutoplay() {
    if (index === final) return;
    if (index === 0) move(1);
    setAutoplay(!playing);
  }

  return <div className="defense" data-playing={playing} ref={root}>
    <header className="defense-top">
      <Link href="/" className="defense-exit"><ArrowLeft className="directional" size={16} />{t("Exit presentation")}</Link>
      <div className="defense-identity"><ShieldCheck size={19} strokeWidth={1.55} /><span>{t("Forensic Research Workbench")}</span></div>
      <div className="defense-tools">
        <LanguageSwitch />
        <button type="button" className="icon-button" aria-label={t(fullscreen ? "Exit fullscreen" : "Toggle fullscreen")}
          title={t(fullscreen ? "Exit fullscreen" : "Toggle fullscreen")} onClick={toggleFullscreen}>
          {fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
        </button>
      </div>
    </header>
    {fullscreenError && <p className="notice" role="status">{t("Fullscreen is unavailable in this browser.")}</p>}
    <section className="defense-stage" tabIndex={-1} aria-label={t("Presentation")} ref={stage}>
      <div className={`defense-slide ${index === 0 ? "defense-opening" : ""}`} data-direction={direction} key={chapter.id}>
        <div className="defense-copy">
          <h1>{index === 0 ? t(title) : t(chapter.name)}</h1>
          <p>{t(chapter.body)}</p>
          {index === final && <p className="defense-conclusion">{t("Preserved evidence makes flagged flows traceable. Missed attacks limit what this pilot can reconstruct.")}</p>}
          <div className="defense-links">
            {index === 0 ? <button type="button" className="button primary" onClick={() => move(1)}><Play size={15} />{t("Start presentation")}</button>
              : index === final ? <button type="button" className="button" onClick={() => move(0)}>{t("Return to opening")}</button> : null}
            <Link href={chapter.route} className="text-link">{t("Open research module")} <ArrowUpRight className="directional" size={15} /></Link>
          </div>
        </div>
        <div className="defense-view">
          {chapter.id === "opening" && <><OpeningNetwork /><div className="network-caption"><bdi>CIC-IDS2017</bdi><span>{t("Temporal holdout")}</span><bdi>FINAL_REPAIRED</bdi></div></>}
          {chapter.id === "problem" && <TrafficScene />}
          {chapter.id === "framework" && <FrameworkScene />}
          {Scene && <Resource request={request}>{data => <Scene data={data} />}</Resource>}
        </div>
      </div>
    </section>
    <footer className="defense-footer">
      <div className="defense-control-row">
        <span className="defense-position" aria-live="polite" aria-atomic="true">
          <span className="defense-sr">{t("{slide} of {total}", { slide: index + 1, total: chapters.length })} · {t(chapter.name)}</span>
          <bdi dir="ltr" aria-hidden="true">{pad(index + 1)} <span>/</span> {pad(chapters.length)}</bdi>
        </span>
        <div className="defense-progress" role="progressbar" aria-label={t("Presentation progress")} aria-valuemin={1} aria-valuemax={chapters.length}
          aria-valuenow={index + 1} style={{ "--progress": (index + 1) / chapters.length } as CSSProperties}><span /></div>
        <div className="defense-transport">
          <button className="button" type="button" disabled={index === 0} onClick={() => move(index - 1)}>
            <ArrowLeft className="directional" size={16} />{t("Previous")}</button>
          <button className="icon-button" type="button" disabled={index === final} aria-pressed={playing} aria-label={t(playing ? "Pause autoplay" : "Start autoplay")}
            title={t(playing ? "Pause autoplay" : "Start autoplay")} onClick={toggleAutoplay}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
          <button className="button primary" type="button" disabled={index === final} onClick={() => move(index + 1)}>
            {t("Next")}<ArrowRight className="directional" size={16} /></button>
        </div>
      </div>
      <nav className="defense-chapters" aria-label={t("Presentation chapters")}>
        {chapters.map((item, position) => <button key={item.id} type="button" data-chapter={item.id}
          aria-current={position === index ? "step" : undefined} aria-label={t(item.name)} title={t(item.name)} onClick={() => move(position)}>
          <bdi>{pad(position + 1)}</bdi><span>{t(item.nav)}</span>
        </button>)}
      </nav>
    </footer>
  </div>;
}
