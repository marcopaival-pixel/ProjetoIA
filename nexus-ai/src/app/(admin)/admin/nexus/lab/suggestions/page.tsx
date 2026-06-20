import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, X, Wrench, TrendingUp, DollarSign } from "lucide-react";

export const metadata: Metadata = {
  title: "Fila de Aprovação - Nexus Lab",
};

export default async function ApprovalQueuePage() {
  const suggestions = await prisma.nexusInnovationSuggestion.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Fila de Aprovação</h2>
      </div>

      <p className="text-muted-foreground">
        Analise as propostas geradas automaticamente pelo motor da Nexus. Aprovar uma ideia a moverá para o Roadmap.
      </p>

      {suggestions.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground bg-muted/20 rounded-lg">
          Nenhuma sugestão pendente no momento.
        </div>
      ) : (
        <div className="grid gap-6">
          {suggestions.map((suggestion) => {
            const tech = suggestion.technicalAnalysis as any;
            const com = suggestion.commercialAnalysis as any;
            const fin = suggestion.financialAnalysis as any;

            return (
              <Card key={suggestion.id} className="border-l-4 border-l-yellow-500">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl">{suggestion.title}</CardTitle>
                      <span className="text-sm text-muted-foreground mt-1 inline-block">
                        {new Date(suggestion.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500">Pendente</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h4 className="font-semibold mb-2">Descrição e Objetivos</h4>
                    <p className="text-sm text-muted-foreground">{suggestion.description}</p>
                    {suggestion.benefits && (
                      <p className="text-sm text-muted-foreground mt-2"><span className="font-medium text-foreground">Benefícios:</span> {suggestion.benefits}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Análise Técnica */}
                    <div className="bg-muted/50 p-4 rounded-md">
                      <div className="flex items-center gap-2 mb-2">
                        <Wrench className="h-4 w-4 text-blue-500" />
                        <h5 className="font-semibold text-sm">Análise Técnica</h5>
                      </div>
                      <div className="text-xs space-y-1 text-muted-foreground">
                        <p>Complexidade: <span className="font-medium">{tech?.complexity || 'N/A'}</span></p>
                        <p>Estimativa: <span className="font-medium">{tech?.timeEstimate || 'N/A'}</span></p>
                      </div>
                    </div>

                    {/* Análise Comercial */}
                    <div className="bg-muted/50 p-4 rounded-md">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="h-4 w-4 text-emerald-500" />
                        <h5 className="font-semibold text-sm">Análise Comercial</h5>
                      </div>
                      <div className="text-xs space-y-1 text-muted-foreground">
                        <p>Impacto: <span className="font-medium">{com?.impact || 'N/A'}</span></p>
                        <p>Upsell: <span className="font-medium">{com?.upsellPotential || 'N/A'}</span></p>
                      </div>
                    </div>

                    {/* Análise Financeira */}
                    <div className="bg-muted/50 p-4 rounded-md">
                      <div className="flex items-center gap-2 mb-2">
                        <DollarSign className="h-4 w-4 text-emerald-500" />
                        <h5 className="font-semibold text-sm">Análise Financeira</h5>
                      </div>
                      <div className="text-xs space-y-1 text-muted-foreground">
                        <p>Economia/Receita: <span className="font-medium">{fin?.estimatedSavings || fin?.estimatedCost || 'N/A'}</span></p>
                        <p>Prioridade: <span className="font-medium">{fin?.priority || 'N/A'}</span></p>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2 border-t pt-4">
                  <Button variant="outline" className="text-red-500 hover:text-red-600">
                    <X className="mr-2 h-4 w-4" /> Rejeitar
                  </Button>
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
                    <Check className="mr-2 h-4 w-4" /> Aprovar para Roadmap
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
