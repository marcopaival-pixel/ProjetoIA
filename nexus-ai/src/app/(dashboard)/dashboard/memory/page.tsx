import { Suspense } from "react";
import { Header } from "@/components/layout/header";
import { MemoryPanel } from "@/components/learning/memory-panel";
import { Loader2 } from "lucide-react";

export default function MemoryPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Memória da IA" />
      <div className="flex-1 overflow-y-auto p-6">
        <p className="text-gray-400 text-sm mb-6 max-w-2xl">
          Camada 3 — memória operacional do dia a dia. Fatos temporários expiram automaticamente; a IA usa essas informações junto com a base protegida e o conhecimento da empresa.
        </p>
        <Suspense
          fallback={
            <div className="flex justify-center py-16">
              <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
            </div>
          }
        >
          <MemoryPanel />
        </Suspense>
      </div>
    </div>
  );
}
