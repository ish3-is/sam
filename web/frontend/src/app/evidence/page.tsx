import { Suspense } from "react";
import { LoadingWorkspace } from "@/components/research/shared";
import { EvidencePage } from "@/components/research/investigation";

export default function Page() {
  return <Suspense fallback={<LoadingWorkspace />}><EvidencePage /></Suspense>;
}
