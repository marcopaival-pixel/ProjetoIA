import { readFileSync } from "fs";
import { createServer as createHttpsServer } from "https";
import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from "http";
import type { RequestListener } from "http";

function readTlsFile(path: string | undefined, label: string): Buffer {
  if (!path) throw new Error(`${label} não configurado para mTLS.`);
  return readFileSync(path);
}

export function isCoreMtlsEnabled(): boolean {
  return process.env.NEXUS_CORE_MTLS_ENABLED === "true";
}

export function createCoreServer(handler: RequestListener) {
  if (!isCoreMtlsEnabled()) {
    return createHttpServer(handler);
  }

  const ca = readTlsFile(process.env.NEXUS_CORE_TLS_CA, "NEXUS_CORE_TLS_CA");
  const cert = readTlsFile(process.env.NEXUS_CORE_TLS_CERT, "NEXUS_CORE_TLS_CERT");
  const key = readTlsFile(process.env.NEXUS_CORE_TLS_KEY, "NEXUS_CORE_TLS_KEY");

  return createHttpsServer(
    {
      ca,
      cert,
      key,
      requestCert: true,
      rejectUnauthorized: true,
    },
    handler
  );
}

export function verifyClientCertificate(req: IncomingMessage): boolean {
  if (!isCoreMtlsEnabled()) return true;

  const socket = req.socket as IncomingMessage["socket"] & {
    authorized?: boolean;
  };

  return socket.authorized === true;
}

export function assertClientCertificate(req: IncomingMessage, res: ServerResponse): boolean {
  if (verifyClientCertificate(req)) return true;
  res.statusCode = 403;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ error: "mTLS client certificate required." }));
  return false;
}
