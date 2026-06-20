import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Banco de Ideias - Nexus Lab",
};

export default async function IdeaBankPage() {
  const ideas = await prisma.nexusIdeaBank.findMany({
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Banco de Ideias</h2>
      </div>
      <p className="text-muted-foreground">Repositório permanente de ideias de Clientes, Admins e da Nexus.</p>

      <div className="border rounded-md mt-6 bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead>Autor</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Prioridade</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Data</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ideas.map((idea) => (
              <TableRow key={idea.id}>
                <TableCell className="font-medium max-w-[300px] truncate" title={idea.description}>
                  {idea.title}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={idea.authorType === "NEXUS" ? "border-primary text-primary" : ""}>
                    {idea.authorType}
                  </Badge>
                </TableCell>
                <TableCell>{idea.category}</TableCell>
                <TableCell>
                  <Badge variant={idea.priority === "ALTA" ? "destructive" : "secondary"}>
                    {idea.priority}
                  </Badge>
                </TableCell>
                <TableCell>{idea.status}</TableCell>
                <TableCell>{new Date(idea.createdAt).toLocaleDateString()}</TableCell>
              </TableRow>
            ))}
            {ideas.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  O Banco de Ideias está vazio.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
