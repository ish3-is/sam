"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes } from "react";
import { DEMO } from "@/lib/research";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export function ResearchLink({ href, ...props }: Props) {
  if (!DEMO) return <Link {...props} href={href} />;

  // Static hosting serves the exported HTML directly.
  const separator = href.search(/[?#]/);
  const path = separator < 0 ? href : href.slice(0, separator);
  const suffix = separator < 0 ? "" : href.slice(separator);
  const base = process.env.NEXT_PUBLIC_RESEARCH_BASE_PATH ?? "";
  const route = path.endsWith("/") ? path : path + "/";
  return <a {...props} href={base + route + suffix} />;
}
