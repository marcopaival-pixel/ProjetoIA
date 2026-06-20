import { coreFetch } from "./remote";
import type { AuditActor } from "@/lib/global-knowledge/audit";

function actorBody(actor: AuditActor, body: Record<string, unknown> = {}) {
  return { ...body, actor };
}

export async function remoteListGlobalKnowledge() {
  const { data } = await coreFetch<{ packages: unknown[] }>("/v1/global-knowledge");
  return data;
}

export async function remoteSeedGlobalKnowledge(actor: AuditActor) {
  const { data } = await coreFetch("/v1/global-knowledge", {
    method: "POST",
    body: actorBody(actor, { action: "seed" }),
  });
  return data;
}

export async function remoteCreateGlobalPackage(data: Record<string, unknown>, actor: AuditActor) {
  const { data: result } = await coreFetch("/v1/global-knowledge", {
    method: "POST",
    body: actorBody(actor, { action: "create", ...data }),
  });
  return result;
}

export async function remoteGetGlobalPackage(id: string) {
  const { data } = await coreFetch<{ package: unknown }>(`/v1/global-knowledge/packages/${id}`);
  return data;
}

export async function remoteUpdateGlobalPackage(id: string, body: Record<string, unknown>) {
  const { data } = await coreFetch(`/v1/global-knowledge/packages/${id}`, {
    method: "PUT",
    body,
  });
  return data;
}

export async function remoteGlobalPackageAction(id: string, body: Record<string, unknown>, actor: AuditActor) {
  const { data } = await coreFetch(`/v1/global-knowledge/packages/${id}`, {
    method: "POST",
    body: actorBody(actor, body),
  });
  return data;
}

export async function remoteGetGlobalVersion(id: string, audit?: boolean) {
  const suffix = audit ? "?audit=1" : "";
  const { data } = await coreFetch(`/v1/global-knowledge/versions/${id}${suffix}`);
  return data;
}

export async function remoteGlobalVersionAction(id: string, body: Record<string, unknown>, actor: AuditActor) {
  const { data } = await coreFetch(`/v1/global-knowledge/versions/${id}`, {
    method: "POST",
    body: actorBody(actor, body),
  });
  return data;
}

export async function remoteUpdateGlobalMemory(id: string, body: Record<string, unknown>, actor: AuditActor) {
  const { data } = await coreFetch(`/v1/global-knowledge/memories/${id}`, {
    method: "PUT",
    body: actorBody(actor, body),
  });
  return data;
}

export async function remoteDeleteGlobalMemory(id: string, actor: AuditActor) {
  const { data } = await coreFetch(`/v1/global-knowledge/memories/${id}`, {
    method: "DELETE",
    body: { actor },
  });
  return data;
}
