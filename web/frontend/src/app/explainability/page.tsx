import { Suspense } from "react";
import { LoadingWorkspace } from "@/components/research/shared";
import { XaiPage } from "@/components/research/labs";

export default function Page() {
  return <Suspense fallback={<LoadingWorkspace />}><XaiPage /></Suspense>;
}
