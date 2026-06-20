import { ChildAIsPanel } from "@/components/athenas/ChildAIsPanel";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "IA Filhas | Athenas Core",
  description: "Gerencie o ecossistema de inteligências especialistas conectadas à IA Mãe.",
};

export default function ChildAIsPage() {
  return <ChildAIsPanel />;
}
