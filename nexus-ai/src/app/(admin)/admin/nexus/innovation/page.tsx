import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, Rocket, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Laboratório de Inovação | Central Nexus",
  description: "Laboratório de Inovação da IA Mãe",
};

export default async function InnovationAdminPage() {
  const suggestions = await prisma.nexusInnovationSuggestion.findMany({
    orderBy: { createdAt: "desc" },
    take: 10
  });

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="mb-2">
        <Link href="/admin/nexus">
          <Button variant="ghost" size="sm" className="text-slate-500 hover:text-slate-800 -ml-3">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para Dashboard
          </Button>
        </Link>
      </div>
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Laboratório de Inovação</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sugestões Analisadas</CardTitle>
            <Lightbulb className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{suggestions.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Melhorias Implementadas</CardTitle>
            <Rocket className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{suggestions.filter(s => s.status === 'DEPLOYED').length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Últimas Ideias Sugeridas pela Nexus</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suggestions.map((sug) => (
                <TableRow key={sug.id}>
                  <TableCell className="font-medium">{sug.title}</TableCell>
                  <TableCell>
                    <Badge variant={sug.status === 'APPROVED' ? "default" : "secondary"}>
                      {sug.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{sug.createdAt.toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
              {suggestions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-4 text-muted-foreground">
                    O Laboratório ainda não processou novas sugestões.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
