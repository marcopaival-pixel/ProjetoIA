import type { IncomingMessage, ServerResponse } from "http";
import { getNexusCoreConfig } from "../../src/lib/nexus-core-client/config";

export function verifyCoreSecret(req: IncomingMessage): boolean {
  const secret = req.headers["x-nexus-core-secret"];
  const expected = getNexusCoreConfig().serviceSecret;
  return typeof secret === "string" && secret === expected;
}

export function readJsonBody<T = Record<string, unknown>>(req: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw.trim()) {
        resolve({} as T);
        return;
      }
      try {
        resolve(JSON.parse(raw) as T);
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

export function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

export function getPathname(url: string | undefined): string {
  if (!url) return "/";
  return new URL(url, "http://localhost").pathname;
}

export function requireAuth(
  req: IncomingMessage,
  res: ServerResponse
): boolean {
  if (verifyCoreSecret(req)) return true;
  sendJson(res, 401, { error: "Unauthorized — invalid Nexus Core secret." });
  return false;
}
