import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Roadmap Inteligente - Nexus Lab",
};

export default async function RoadmapPage() {
  const items = await prisma.roadmapItem.findMany({
    include: {
      suggestion: true,
      idea: true
    },
    orderBy: [
      { status: 'asc' },
      { priorityRank: 'desc' }
    ]
  });

  // Agrupando para o Kanban
  const planned = items.filter(i => i.status === "PLANNED");
  const inProgress = items.filter(i => i.status === "IN_PROGRESS");
  const done = items.filter(i => i.status === "DONE");

  const renderCard = (item: any) => {
    const title = item.suggestion?.title || item.idea?.title || "Item sem título";
    return (
      <Card key={item.id} className="mb-4">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="flex gap-2 text-xs mt-2">
            <Badge variant="outline">Rank: {item.priorityRank}</Badge>
            {item.suggestion && <Badge variant="secondary" className="bg-blue-500/10 text-blue-500">Auto-sugestão</Badge>}
            {item.idea && <Badge variant="secondary" className="bg-purple-500/10 text-purple-500">Ideia</Badge>}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <h2 className="text-3xl font-bold tracking-tight">Roadmap Inteligente</h2>
      <p className="text-muted-foreground">Priorização automática gerada pela Nexus com base em Impacto vs Urgência.</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        {/* Coluna Planejado */}
        <div className="bg-muted/30 p-4 rounded-lg">
          <h3 className="font-semibold text-lg mb-4 flex items-center justify-between">
            Planejado <Badge>{planned.length}</Badge>
          </h3>
          <div className="space-y-4">
            {planned.map(renderCard)}
            {planned.length === 0 && <div className="text-sm text-muted-foreground text-center py-4">Vazio</div>}
          </div>
        </div>

        {/* Coluna Em Andamento */}
        <div className="bg-muted/30 p-4 rounded-lg">
          <h3 className="font-semibold text-lg mb-4 flex items-center justify-between">
            Em Desenvolvimento <Badge variant="secondary">{inProgress.length}</Badge>
          </h3>
          <div className="space-y-4">
            {inProgress.map(renderCard)}
            {inProgress.length === 0 && <div className="text-sm text-muted-foreground text-center py-4">Vazio</div>}
          </div>
        </div>

        {/* Coluna Concluído */}
        <div className="bg-muted/30 p-4 rounded-lg">
          <h3 className="font-semibold text-lg mb-4 flex items-center justify-between">
            Implantado <Badge className="bg-emerald-500">{done.length}</Badge>
          </h3>
          <div className="space-y-4">
            {done.map(renderCard)}
            {done.length === 0 && <div className="text-sm text-muted-foreground text-center py-4">Vazio</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
