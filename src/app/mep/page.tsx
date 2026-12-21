import type { Metadata } from "next";
import ServiceDisciplinePage, { buildDisciplineMetadata } from "@/components/ServiceDisciplinePage";
import { systemById } from "@/lib/content";

const system = systemById("mep");
export const metadata: Metadata = buildDisciplineMetadata(system);
export default function Page() { return <ServiceDisciplinePage system={system} />; }
