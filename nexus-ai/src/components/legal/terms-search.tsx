"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TermsSearchProps = {
  value: string;
  onChange: (value: string) => void;
  resultCount: number;
  className?: string;
};

export function TermsSearch({
  value,
  onChange,
  resultCount,
  className,
}: TermsSearchProps) {
  return (
    <div className={cn("relative", className)}>
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        placeholder="Buscar nos termos de uso..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="landing-glass h-11 pl-10 pr-10"
        aria-label="Buscar nos termos de uso"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          aria-label="Limpar busca"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      {value && (
        <p className="mt-2 text-xs text-muted-foreground">
          {resultCount} seção{resultCount !== 1 ? "ões" : ""} encontrada
          {resultCount !== 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
