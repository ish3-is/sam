"use client";

import { useLocale } from "@/lib/locale";
import { ResearchLink as Link } from "@/components/research/link";

export default function NotFound() {
  const { t } = useLocale();
  return <div className="page-heading"><div><h1>{t("Research page unavailable")}</h1>
    <p>{t("Use the workbench navigation to return to the archived research modules.")}</p></div>
    <Link className="button primary" href="/">{t("Research overview")}</Link></div>;
}
