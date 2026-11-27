// src/app/layout.tsx
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { ResearchShell } from "@/components/research/shell";

export const metadata: Metadata = {
  title: "Forensic Research Workbench",
  description: "An academic workbench for intrusion detection, forensic evidence, and explainable model evaluation.",
  icons: { icon: `${process.env.NEXT_PUBLIC_RESEARCH_BASE_PATH ?? ""}/research/mark.svg` },
};

const camelFaces = [
  [100, "Thin"], [200, "ExtraLight"], [300, "Light"], [400, "Regular"],
  [500, "Medium"], [800, "Bold"], [900, "ExtraBold"],
] as const;
const availableFonts = new Set(process.env.RESEARCH_CAMEL_WEIGHTS?.split(","));
const camelCss = camelFaces.map(([weight, name]) => {
  const url = `${process.env.NEXT_PUBLIC_RESEARCH_BASE_PATH ?? ""}/research/fonts/camel-${weight}.otf`;
  const local = `local("The Year of The Camel ${name}"),local("TheYearofTheCamel-${name}")`;
  const source = availableFonts.has(String(weight)) ? `url(${JSON.stringify(url)}) format("opentype"),${local}` : local;
  return `@font-face{font-family:"Year of the Camel";src:${source};font-weight:${weight};font-style:normal;font-display:swap;unicode-range:U+0600-06FF,U+0750-077F,U+0870-089F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF;}`;
}).join("");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="dark" />
        <meta name="theme-color" content="#0a101c" />
        <style dangerouslySetInnerHTML={{ __html: camelCss }} />
      </head>
      <body
        className={`${GeistSans.variable} ${GeistMono.variable}`}
      >
        <ResearchShell>{children}</ResearchShell>
      </body>
    </html>
  );
}
