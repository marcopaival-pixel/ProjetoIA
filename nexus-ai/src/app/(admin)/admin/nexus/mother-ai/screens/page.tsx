import { Metadata } from "next";
import { MotherScreenLibrary } from "@/components/mother-ai/mother-screen-library";

export const metadata: Metadata = {
  title: "Biblioteca de Telas | IA Mãe",
  description: "Catálogo de telas inteligentes disponíveis para a IA Mãe Athenas.",
};

export default function MotherScreensPage() {
  return (
    <div className="w-full h-full max-w-7xl mx-auto flex flex-col p-4 md:p-8 overflow-y-auto custom-scrollbar">
      <MotherScreenLibrary />
    </div>
  );
}
