import { IncidentsPage } from "@/components/research/investigation";
import snapshot from "../../../../public/research/snapshot.json";

export const dynamicParams = false;

export function generateStaticParams() {
  return snapshot.incidents.map(incident => ({ id: incident.incident_id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <IncidentsPage initialId={(await params).id} />;
}
