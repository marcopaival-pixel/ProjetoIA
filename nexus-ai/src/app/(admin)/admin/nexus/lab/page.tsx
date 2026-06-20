"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrainCircuit, Lightbulb, Play, Map, History } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function NexusLabDashboard() {
  const [loading, setLoading] = useState(false);

  const runManualAnalysis = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/nexus-lab/run", { method: "POST" });
      if (res.ok) {
        alert("Análise processada. Novas sugestões podem ter sido geradas na Fila de Aprovação!");
      }
    } catch (err) {
      alert("Erro ao executar análise.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Nexus Innovation Lab</h2>
        <div className="flex space-x-2">
          <Button onClick={runManualAnalysis} disabled={loading} variant="secondary">
            <Play className="mr-2 h-4 w-4" />
            {loading ? "Processando..." : "Rodar Análise Agora"}
          </Button>
          <Link href="/admin/nexus/consulting">
            <Button>
              <BrainCircuit className="mr-2 h-4 w-4" />
              IA Consultora
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/nexus/lab/suggestions" className="hover:opacity-80 transition-opacity">
          <Card className="h-full bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="text-xl flex items-center">
                <Lightbulb className="mr-2 h-5 w-5 text-yellow-500" />
                Fila de Aprovação
              </CardTitle>
              <CardDescription>Análises e sugestões geradas automaticamente pela Nexus.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Revise melhorias propostas para a plataforma.</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/nexus/lab/roadmap" className="hover:opacity-80 transition-opacity">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-xl flex items-center">
                <Map className="mr-2 h-5 w-5 text-blue-500" />
                Roadmap
              </CardTitle>
              <CardDescription>Priorização inteligente de entregas.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Funcionalidades ranqueadas por impacto e urgência.</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/nexus/lab/ideas" className="hover:opacity-80 transition-opacity">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-xl flex items-center">
                <Lightbulb className="mr-2 h-5 w-5 text-emerald-500" />
                Banco de Ideias
              </CardTitle>
              <CardDescription>Repositório de ideias de clientes e admins.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Mantenha registro permanente de insights.</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/nexus/lab/memory" className="hover:opacity-80 transition-opacity">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-xl flex items-center">
                <History className="mr-2 h-5 w-5 text-purple-500" />
                Memória Corporativa
              </CardTitle>
              <CardDescription>Histórico de decisões e aprendizados.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">O que funcionou e o que não funcionou.</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Gargalos Detectados (Tempo Real)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex flex-col gap-1 border-b pb-2">
                <span className="font-medium text-red-500">Alto Consumo de Custos LLM</span>
                <span className="text-sm text-muted-foreground">O modelo gpt-4o está representando 80% do custo, mas a maioria das queries é simples.</span>
              </div>
              <div className="flex flex-col gap-1 border-b pb-2">
                <span className="font-medium text-orange-500">Baixa Adoção: Módulo de Templates</span>
                <span className="text-sm text-muted-foreground">Menos de 5% dos clientes ativaram um template no último mês.</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
