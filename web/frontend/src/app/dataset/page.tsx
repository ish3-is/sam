import { Suspense } from "react";
import { LoadingWorkspace } from "@/components/research/shared";
import { DatasetPage } from "@/components/research/labs";

export default function Page() {
  return <Suspense fallback={<LoadingWorkspace />}><DatasetPage /></Suspense>;
}
