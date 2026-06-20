"use client";

import { useEffect, useState } from "react";
import { Download, Monitor, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type EligibleChildAI = {
  id: string;
  name: string;
  slug: string;
  primaryColor: string;
  accentColor: string;
};

type ReleaseInfo = {
  productName: string;
  channelLabel: string;
  version: string;
  fileName: string;
  downloadUrl: string;
  fileSize?: number | null;
  fileAvailable?: boolean;
  checksum?: string | null;
  releaseNotes?: string | null;
  plan?: string;
  planLimit?: number;
  eligibleChildAIs?: EligibleChildAI[];
  canChooseChildAI?: boolean;
  selectedChildAIId?: string | null;
  requirements?: { os: string; dependencies: string[] };
};

type Props = {
  apiPath: string;
  title: string;
  description: string;
};

function formatBytes(bytes?: number | null) {
  if (!bytes) return null;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function DesktopDownloadPanel({ apiPath, title, description }: Props) {
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedChildAIId, setSelectedChildAIId] = useState<string>("");
  const [savingPreference, setSavingPreference] = useState(false);

  useEffect(() => {
    void fetch(apiPath)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Instalador indisponível");
        }
        return res.json() as Promise<ReleaseInfo>;
      })
      .then((data) => {
        setRelease(data);
        setSelectedChildAIId(data.selectedChildAIId ?? data.eligibleChildAIs?.[0]?.id ?? "");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [apiPath]);

  async function savePreference(childAIId: string) {
    setSavingPreference(true);
    try {
      const res = await fetch(apiPath, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childAIId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Erro ao salvar IA Filha");
      }
      setSelectedChildAIId(childAIId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar preferência");
    } finally {
      setSavingPreference(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#12121f] p-6 text-gray-400">
        Carregando instalador...
      </div>
    );
  }

  if (error || !release) {
    return (
      <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6 text-amber-200">
        {error || "Instalador ainda não publicado. Execute o build Tauri e copie o .exe para public/downloads."}
      </div>
    );
  }

  const selectedChild = release.eligibleChildAIs?.find((c) => c.id === selectedChildAIId);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#12121f] p-6 md:p-8 space-y-6">
      <div className="flex items-start gap-4">
        <div className="rounded-xl bg-indigo-500/10 p-3">
          <Monitor className="w-6 h-6 text-indigo-400" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-white">{title}</h3>
          <p className="text-gray-400 mt-1">{description}</p>
        </div>
      </div>

      {release.planLimit !== undefined && (
        <p className="text-sm text-gray-400">
          Plano <span className="text-white font-medium">{release.plan}</span> — até{" "}
          {release.planLimit} IA{release.planLimit === 1 ? "" : "s"} Filha
          {release.planLimit === 1 ? "" : "s"} incluída{release.planLimit === 1 ? "" : "s"} no desktop.
        </p>
      )}

      {release.canChooseChildAI && (release.eligibleChildAIs?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-white/5 bg-black/20 p-4 space-y-3">
          <p className="text-sm text-gray-300 font-medium">Escolha a IA Filha para o desktop</p>
          <p className="text-xs text-gray-500">
            Você tem mais de 2 IAs no plano. Selecione qual assistente será instalada neste computador.
          </p>
          <div className="grid gap-2">
            {release.eligibleChildAIs?.map((child) => (
              <label
                key={child.id}
                className={`flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer transition-colors ${
                  selectedChildAIId === child.id
                    ? "border-indigo-500/50 bg-indigo-500/10"
                    : "border-white/5 hover:border-white/10"
                }`}
              >
                <input
                  type="radio"
                  name="desktop-child-ai"
                  checked={selectedChildAIId === child.id}
                  onChange={() => void savePreference(child.id)}
                  disabled={savingPreference}
                />
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ background: child.primaryColor }}
                />
                <span className="text-white text-sm">{child.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {!release.canChooseChildAI && selectedChild && (
        <div className="rounded-xl border border-white/5 bg-black/20 p-4">
          <p className="text-sm text-gray-500">IA Filha vinculada ao desktop</p>
          <p className="text-white font-medium mt-1">{selectedChild.name}</p>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4 text-sm">
        <div className="rounded-xl border border-white/5 bg-black/20 p-4 space-y-2">
          <p className="text-gray-500">Produto</p>
          <p className="text-white font-medium">{release.productName}</p>
          <p className="text-gray-400">Versão {release.version}</p>
          {formatBytes(release.fileSize) && (
            <p className="text-gray-400">Tamanho: {formatBytes(release.fileSize)}</p>
          )}
        </div>
        <div className="rounded-xl border border-white/5 bg-black/20 p-4 space-y-2">
          <p className="text-gray-500 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> Requisitos
          </p>
          <p className="text-white">{release.requirements?.os ?? "Windows 10/11"}</p>
          <ul className="text-gray-400 list-disc list-inside">
            {(release.requirements?.dependencies ?? []).map((dep) => (
              <li key={dep}>{dep}</li>
            ))}
          </ul>
        </div>
      </div>

      {release.releaseNotes && (
        <p className="text-sm text-gray-400 border-l-2 border-indigo-500/40 pl-4">{release.releaseNotes}</p>
      )}

      <a
        href={release.fileAvailable === false ? undefined : release.downloadUrl}
        download={release.fileAvailable === false ? undefined : release.fileName}
        aria-disabled={release.fileAvailable === false}
        className={cn(
          "inline-flex items-center gap-2 rounded-xl px-5 py-3 font-medium transition-colors",
          release.fileAvailable === false
            ? "bg-white/10 text-gray-500 cursor-not-allowed pointer-events-none"
            : "bg-indigo-600 hover:bg-indigo-500 text-white"
        )}
      >
        <Download className="w-5 h-5" />
        {release.fileAvailable === false
          ? "Instalador ainda não publicado"
          : `Baixar ${release.fileName}`}
      </a>

      {release.fileAvailable === false && (
        <p className="text-sm text-amber-200/90 border border-amber-500/20 bg-amber-500/5 rounded-xl px-4 py-3">
          O registro de release existe, mas o arquivo <span className="font-mono">{release.fileName}</span>{" "}
          ainda não está em <span className="font-mono">public/downloads/</span>. Gere o build Tauri e
          copie o instalador para essa pasta (ou execute{" "}
          <span className="font-mono">athenas-desktop/build-and-publish.cmd</span>).
        </p>
      )}

      {release.checksum && (
        <p className="text-xs text-gray-500 break-all">SHA256: {release.checksum}</p>
      )}
    </div>
  );
}
