"use client";

import { useLocale } from "@/lib/locale";

import { ResearchLink as Link } from "./link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useState, type ReactNode } from "react";
import { Activity, BookOpen, Boxes, CircuitBoard, Database, Fingerprint, FlaskConical, GitBranch, LayoutGrid, Menu, Presentation, ShieldCheck, X } from "lucide-react";
import { DEMO } from "@/lib/research";

const groups = [
  { name: "Workbench", links: [
    { href: "/", label: "Research overview", Icon: LayoutGrid },
    { href: "/detection", label: "Security operations", Icon: Activity },
    { href: "/evidence", label: "Digital forensics", Icon: Fingerprint, aliases: ["/provenance"] },
    { href: "/incidents", label: "Incident investigation", Icon: GitBranch, aliases: ["/timeline", "/si-rc", "/rca"] },
  ] },
  { name: "Research labs", links: [
    { href: "/explainability", label: "Explainable AI lab", Icon: CircuitBoard, aliases: ["/xai"] },
    { href: "/models", label: "Model evaluation", Icon: FlaskConical },
    { href: "/dataset", label: "Dataset explorer", Icon: Database },
  ] },
  { name: "Study", links: [
    { href: "/methodology", label: "Methodology", Icon: Boxes },
    { href: "/about", label: "About the research", Icon: BookOpen },
  ] },
];

export function LanguageSwitch() {
  const { language, setLanguage, t } = useLocale();
  return <div className="language-switch" role="group" aria-label={t("Language")}>
    <button type="button" lang="en" aria-label="English" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>EN</button>
    <button type="button" lang="ar" aria-label="العربية" aria-pressed={language === "ar"} onClick={() => setLanguage("ar")}>عربي</button>
  </div>;
}

export function ResearchShell({ children }: { children: ReactNode }) {
  const { dir, language, t } = useLocale();
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
    document.title = t("Forensic Research Workbench");
    document.querySelector('meta[name="description"]')?.setAttribute("content",
      t("An academic workbench for intrusion detection, forensic evidence, and explainable model evaluation."));
  }, [dir, language, t]);
  const path = usePathname().replace(/\/$/, "") || "/";
  const [mobile, setMobile] = useState(false);
  const current = groups.flatMap(group => group.links).find(link =>
    [link.href, ...(link.aliases ?? [])].some(href => path === href || (href !== "/" && path.startsWith(href + "/"))));

  if (path === "/presentation") return <main id="content" className="presentation">{children}</main>;

  return <div className="shell">
    <a href="#content" className="skip-link">{t("Skip to content")}</a>
    {mobile && <button type="button" className="nav-backdrop" aria-label={t("Close navigation")} onClick={() => setMobile(false)} />}
    <aside id="research-nav" className={`rail ${mobile ? "rail-open" : ""}`} aria-label={t("Workspace")}>
      <Link className="brand" href="/" onClick={() => setMobile(false)}>
        <span className="brand-mark"><ShieldCheck size={23} /></span>
        <span><strong>{t("Forensic Research")}</strong><small>{t("Master’s workbench")}</small></span>
      </Link>
      <nav aria-label={t("Research modules")}>
        {groups.map(group => <div key={group.name} className="nav-group">
          <p>{t(group.name)}</p>
          {group.links.map(({ href, label, Icon }) =>
            <Link key={href} href={href} onClick={() => setMobile(false)} aria-current={current?.href === href ? "page" : undefined}>
              <Icon size={17} aria-hidden="true" />{t(label)}
            </Link>,
          )}
        </div>)}
      </nav>
      <div className="rail-foot"><Database size={17} aria-hidden="true" /><div><strong>CIC-IDS2017</strong><small>{t("Benchmark dataset")}</small></div></div>
    </aside>
    <div className="workbench">
      <header className="topline">
        <div className="breadcrumbs">
          <button type="button" className="icon-button mobile-menu" aria-label={mobile ? t("Close navigation") : t("Open navigation")}
            aria-expanded={mobile} aria-controls="research-nav" onClick={() => setMobile(!mobile)}>{mobile ? <X size={20} /> : <Menu size={20} />}</button>
          <span className="crumb-root">{t("Research workbench")}</span><span className="crumb-root" aria-hidden="true">/</span><strong>{t(current?.label ?? "Research")}</strong>
        </div>
        <div className="top-actions">
          <span className="mode"><span />{DEMO ? t("Static demonstration") : t("Local API mode")}</span>
          <LanguageSwitch />
          <Link href="/presentation" className="button top-present" aria-label={t("Presentation")}><Presentation size={17} /><span>{t("Presentation")}</span></Link>
        </div>
      </header>
      <main id="content" className="workspace" tabIndex={-1}>{children}</main>
    </div>
  </div>;
}
