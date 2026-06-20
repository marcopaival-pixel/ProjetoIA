"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BrainCircuit, Loader2 } from "lucide-react";

interface RequestModalProps {
  childAIId?: string;
}

export function NexusRequestModal({ childAIId }: RequestModalProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState("SUGGESTION");
  const [description, setDescription] = useState("");

  const onSubmit = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/nexus/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          childAIId,
          payload: { description }
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.error || "Erro ao solicitar à Nexus.");
        return;
      }

      setOpen(false);
      setDescription("");
      alert("Solicitação enviada com sucesso!");
    } catch (error) {
      console.error(error);
      alert("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <BrainCircuit className="h-4 w-4 text-primary" />
          Solicitar à Nexus
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Solicitação à IA Mãe (Nexus)</DialogTitle>
          <DialogDescription>
            Peça para a Nexus analisar, otimizar ou criar agentes para você. 
            Sujeito às regras do seu plano.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="type" className="text-right">
              Ação
            </Label>
            <div className="col-span-3">
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AGENT_CREATION">Criar novo Agente</SelectItem>
                  <SelectItem value="AUTOMATION">Criar Automação</SelectItem>
                  <SelectItem value="OPTIMIZATION">Otimizar Prompts</SelectItem>
                  <SelectItem value="ANALYSIS">Analisar Desempenho</SelectItem>
                  <SelectItem value="SUGGESTION">Sugestão de Melhoria</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="desc" className="text-right">
              Detalhes
            </Label>
            <Textarea
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Preciso de um agente focado em retenção de clientes..."
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <Button disabled={loading || !description} onClick={onSubmit}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enviar para Nexus
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
