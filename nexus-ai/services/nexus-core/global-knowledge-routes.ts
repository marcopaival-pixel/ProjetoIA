import type { IncomingMessage, ServerResponse } from "http";
import { readJsonBody, sendJson } from "./http";
import * as gk from "../../src/lib/nexus-core-client/global-knowledge-embedded";
import type { AuditActor } from "../../src/lib/global-knowledge/audit";
import { GlobalKnowledgeError } from "../../src/lib/global-knowledge/service";

function actorFromBody(body: Record<string, unknown>): AuditActor | null {
  const actor = body.actor as AuditActor | undefined;
  if (!actor?.userId) return null;
  return actor;
}

export async function handleGlobalKnowledgeRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
  method: string
): Promise<boolean> {
  try {
    if (pathname === "/v1/global-knowledge" && method === "GET") {
      sendJson(res, 200, await gk.embeddedListGlobalKnowledge());
      return true;
    }

    if (pathname === "/v1/global-knowledge" && method === "POST") {
      const body = await readJsonBody<Record<string, unknown>>(req);
      const actor = actorFromBody(body);
      if (!actor) {
        sendJson(res, 400, { error: "actor.userId é obrigatório." });
        return true;
      }

      if (body.action === "seed") {
        sendJson(res, 200, await gk.embeddedSeedGlobalKnowledge(actor));
        return true;
      }

      const result = await gk.embeddedCreateGlobalPackage(
        {
          name: body.name as string,
          segment: body.segment as string | undefined,
          description: body.description as string | undefined,
          accessLevel: body.accessLevel as never,
          categories: body.categories as never,
        },
        actor
      );
      sendJson(res, 200, result);
      return true;
    }

    const packageMatch = pathname.match(/^\/v1\/global-knowledge\/packages\/([^/]+)$/);
    if (packageMatch) {
      const id = packageMatch[1];

      if (method === "GET") {
        const result = await gk.embeddedGetGlobalPackage(id);
        if (!result) {
          sendJson(res, 404, { error: "Pacote não encontrado." });
          return true;
        }
        sendJson(res, 200, result);
        return true;
      }

      if (method === "PUT") {
        const body = await readJsonBody<Record<string, unknown>>(req);
        sendJson(res, 200, await gk.embeddedUpdateGlobalPackage(id, body));
        return true;
      }

      if (method === "POST") {
        const body = await readJsonBody<Record<string, unknown>>(req);
        const actor = actorFromBody(body);
        if (!actor) {
          sendJson(res, 400, { error: "actor.userId é obrigatório." });
          return true;
        }
        sendJson(res, 200, await gk.embeddedGlobalPackageAction(id, body, actor));
        return true;
      }
    }

    const versionMatch = pathname.match(/^\/v1\/global-knowledge\/versions\/([^/]+)$/);
    if (versionMatch) {
      const id = versionMatch[1];

      if (method === "GET") {
        const url = new URL(req.url ?? "/", "http://localhost");
        const result = await gk.embeddedGetGlobalVersion(id, url.searchParams.get("audit") === "1");
        if (!result) {
          sendJson(res, 404, { error: "Versão não encontrada." });
          return true;
        }
        sendJson(res, 200, result);
        return true;
      }

      if (method === "POST") {
        const body = await readJsonBody<Record<string, unknown>>(req);
        const actor = actorFromBody(body);
        if (!actor) {
          sendJson(res, 400, { error: "actor.userId é obrigatório." });
          return true;
        }
        sendJson(res, 200, await gk.embeddedGlobalVersionAction(id, body, actor));
        return true;
      }
    }

    const memoryMatch = pathname.match(/^\/v1\/global-knowledge\/memories\/([^/]+)$/);
    if (memoryMatch) {
      const id = memoryMatch[1];

      if (method === "PUT") {
        const body = await readJsonBody<Record<string, unknown>>(req);
        const actor = actorFromBody(body);
        if (!actor) {
          sendJson(res, 400, { error: "actor.userId é obrigatório." });
          return true;
        }
        sendJson(res, 200, await gk.embeddedUpdateGlobalMemory(id, body, actor));
        return true;
      }

      if (method === "DELETE") {
        const body = await readJsonBody<Record<string, unknown>>(req);
        const actor = actorFromBody(body);
        if (!actor) {
          sendJson(res, 400, { error: "actor.userId é obrigatório." });
          return true;
        }
        sendJson(res, 200, await gk.embeddedDeleteGlobalMemory(id, actor));
        return true;
      }
    }

    return false;
  } catch (error) {
    if (error instanceof GlobalKnowledgeError) {
      sendJson(res, 400, { error: error.message });
      return true;
    }
    throw error;
  }
}
