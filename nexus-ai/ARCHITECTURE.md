# Arquitetura de Proteção Athenas / Nexus

Documentação da arquitetura em camadas para isolar a **IA Mãe (Nexus Core)** das **IAs Filhas** e do SaaS multi-tenant, conforme o plano definido em `docto/protecao.txt`.

Implementação em **4 fases**, todas concluídas neste repositório.

---

## Visão geral

```
                         [ VPN / Rede Privada ]
                                    │
    Clientes ──► SaaS (Next.js) ────┼──► nginx :8100 (LB)
         │                          │         │
         │                          │    ┌────┼────┐
         │                          │    ▼    ▼    ▼
         │                          │  core-1 core-2 core-3
         │                          │  (Nexus Core Service)
         │                          │         │
         │                          │    postgres_core
         │                          │    MotherAI, Knowledge,
         │                          │    GatewayAuditLog
         │                          │
         └──────────────────────────┴──► postgres_saas
                                          tenants, ChildAI,
                                          NexusRequest, chat
```

### Princípios

1. **IA Filha nunca fala direto com a IA Mãe** — tráfego passa pelo Gateway Nexus.
2. **Zero Trust** — token, assinatura, permissão e auditoria em cada operação crítica.
3. **Separação física progressiva** — monolito → serviço → banco isolado → cluster redundante.
4. **Aprovação humana** — operações críticas ficam `PENDING` até superadmin aprovar.

---

## Camadas

| Camada | Componente | Responsabilidade |
|--------|------------|------------------|
| **Nível 1** | IA Mãe (Nexus Core) | Conhecimento global, config da Mother AI, políticas, auditoria do núcleo |
| **Nível 2** | Gateway Nexus | Filtra, bloqueia ataques (Shield), registra logs, enfileira aprovações |
| **Nível 3** | IAs Filhas (SaaS) | Chat, tenants, billing, conhecimento por organização |

---

## Fases de implantação

### Fase 1 — Gateway lógico (monolito)

**Objetivo:** criar a fronteira de código antes de separar infraestrutura.

| Item | Local |
|------|-------|
| Gateway (whitelist, Shield, auditoria) | `src/lib/security/nexus-gateway/` |
| Camada de acesso ao núcleo | `src/lib/db/nexus-core.ts` |
| API de entrada filha → mãe | `POST /api/nexus/gateway` |
| Compat. modal "Solicitar à Nexus" | `POST /api/nexus/requests` |
| Fila de aprovação admin | `PATCH /api/admin/nexus/gateway/requests` |
| Painel Gateway | `/admin/nexus/gateway` |
| Shield no chat das filhas | `src/app/api/chat/route.ts` |

**Operações whitelisted:**

- `SUBMIT_REQUEST` — solicitação à IA Mãe (exige aprovação)
- `SYNC_KNOWLEDGE` — sync de pacote global (exige aprovação)
- `QUERY_STATUS` — consulta status das solicitações

**Modelos Prisma:**

- `GatewayAuditLog` — tráfego do gateway
- `NexusRequest` — fila de aprovação (permanece no banco SaaS por FK com `Organization`)

---

### Fase 2 — Serviço HTTP separado

**Objetivo:** extrair a IA Mãe para processo independente, mantendo compatibilidade local.

| Item | Local |
|------|-------|
| Serviço HTTP | `services/nexus-core/index.ts` |
| Cliente embedded/remote | `src/lib/nexus-core-client/` |
| Modo embedded (default) | `NEXUS_CORE_MODE=embedded` |
| Modo remote | `NEXUS_CORE_MODE=remote` |

**Endpoints do Nexus Core (`/v1/*`):**

```
GET   /v1/health
GET   /v1/cluster
POST  /v1/gateway
GET   /v1/gateway/audit
GET   /v1/requests/pending
PATCH /v1/requests/:id
GET   /v1/mother-ai
PUT   /v1/mother-ai
GET   /v1/mother-ai/inheritance
GET   /v1/global-knowledge
POST  /v1/global-knowledge
GET   /v1/global-knowledge/packages/:id
PUT   /v1/global-knowledge/packages/:id
POST  /v1/global-knowledge/packages/:id
GET   /v1/global-knowledge/versions/:id
POST  /v1/global-knowledge/versions/:id
PUT   /v1/global-knowledge/memories/:id
DELETE /v1/global-knowledge/memories/:id
```

Autenticação serviço-a-serviço: header `X-Nexus-Core-Secret`.

**Scripts:**

```bash
npm run dev:core      # sobe um nó local
npm run dev           # sobe o SaaS Next.js
```

---

### Fase 3 — Banco isolado + rede privada

**Objetivo:** separar fisicamente dados do núcleo e restringir acesso administrativo.

| Banco | Variável | Conteúdo |
|-------|----------|----------|
| **SaaS** | `DATABASE_URL` | Organizations, ChildAI, NexusRequest, chat, billing |
| **Core** | `NEXUS_CORE_DATABASE_URL` | MotherAI, KnowledgePackage, GlobalMemory, GatewayAuditLog |

| Item | Local |
|------|-------|
| Client Prisma do core | `src/lib/db/nexus-core-db.ts` |
| Global Knowledge no core | `src/lib/global-knowledge/` + rotas `/v1/global-knowledge/*` |
| Sync cross-DB | `src/lib/governance/KnowledgeSyncService.ts` (lê core, grava SaaS) |
| IP whitelist admin | `src/lib/security/nexus-private-access.ts` |
| IP whitelist core | `services/nexus-core/network-guard.ts` |
| Docker rede privada | `docker-compose.stack.yml` |

**Variáveis de rede:**

```env
NEXUS_ADMIN_ALLOWED_IPS=127.0.0.1,10.0.0.0/8
NEXUS_CORE_ALLOWED_IPS=127.0.0.1,10.0.0.0/8,172.16.0.0/12
NEXUS_CORE_BIND_HOST=127.0.0.1
```

Vazio = sem restrição (útil em dev).

**Script de schema no banco core:**

```bash
npm run db:core:push
```

---

### Fase 4 — Cluster redundante

**Objetivo:** múltiplos nós da IA Mãe com load balancing e failover.

| Item | Local |
|------|-------|
| Failover client-side | `src/lib/nexus-core-client/cluster.ts` |
| Round-robin + health probe | cache 15s, timeout 5s |
| nginx load balancer | `infra/nginx/nexus-core.conf` |
| 3 réplicas Docker | `nexus-core-1/2/3` em `docker-compose.stack.yml` |
| Status do cluster | `GET /api/admin/nexus/gateway/cluster` |
| Identidade do nó | `NEXUS_CORE_NODE_ID` (ex.: `core-1`) |

**Topologia Docker:**

```
nexus-core-1 :8101 ─┐
nexus-core-2 :8102 ─┼─► nexus-core-lb (nginx :8100)
nexus-core-3 :8103 ─┘
         │
    postgres_core (compartilhado entre nós)
```

**Quorum:** maioria dos nós saudáveis (`healthy >= ceil(total/2)`). O painel admin exibe **SEM QUORUM** quando degradado.

---

## Fluxos principais

### 1. Cliente → IA Filha (chat)

```
Cliente → POST /api/chat
       → Nexus Shield (bloqueio prompt injection)
       → contexto RAG da filha
       → resposta (sem acesso direto à IA Mãe)
```

### 2. IA Filha → solicitação à IA Mãe

```
Dashboard → POST /api/nexus/requests  (ou /api/nexus/gateway)
         → nexusCoreClient (embedded ou remote)
         → Gateway Nexus (Shield + whitelist)
         → NexusRequest status=PENDING
         → Superadmin aprova em /admin/nexus/gateway
         → execução (ex.: KnowledgeSyncService)
```

### 3. Admin → Global Knowledge

```
Admin → /api/admin/global-knowledge/*
     → nexusCoreClient.globalKnowledge
     → Nexus Core /v1/global-knowledge/*
     → postgres_core
```

### 4. Herança na criação de IA Filha

```
Biblioteca → createChildAIFromLibrary
          → nexusCoreClient.getMotherAIForInheritance()
          → personality, voice, systemPrompt herdados
```

---

## Variáveis de ambiente

Referência completa em [`.env.example`](.env.example).

| Variável | Fase | Descrição |
|----------|------|-----------|
| `NEXUS_CORE_MODE` | 2 | `embedded` ou `remote` |
| `NEXUS_CORE_URL` | 2 | URL do LB ou nó único |
| `NEXUS_CORE_URLS` | 4 | Lista de nós para failover (vírgula) |
| `NEXUS_CORE_DATABASE_URL` | 3 | Banco físico do núcleo |
| `NEXUS_CORE_SERVICE_SECRET` | 2 | Secret serviço-a-serviço |
| `NEXUS_CORE_NODE_ID` | 4 | ID do nó (`core-1`, etc.) |
| `NEXUS_CORE_BIND_HOST` | 3 | Interface de bind (`127.0.0.1` ou `0.0.0.0`) |
| `NEXUS_ADMIN_ALLOWED_IPS` | 3 | Whitelist admin (SaaS) |
| `NEXUS_CORE_ALLOWED_IPS` | 3 | Whitelist acesso ao core |
| `GATEWAY_URL` | — | Microserviço de evolução (separado do Gateway Nexus) |

---

## Comandos úteis

```bash
# Desenvolvimento local — nó único
npm run dev:core
npm run dev

# Stack completa (3 nós + LB + postgres_saas + postgres_core + redis)
npm run dev:stack
npm run db:core:push

# Encerrar stack
npm run dev:stack:down

# Testes (inclui gateway, cluster, rede privada)
npm test
```

---

## Estrutura de arquivos

```
nexus-ai/
├── services/nexus-core/           # Serviço HTTP da IA Mãe (Fase 2+)
│   ├── index.ts
│   ├── http.ts
│   ├── network-guard.ts
│   └── global-knowledge-routes.ts
├── src/lib/
│   ├── nexus-core-client/       # Cliente embedded/remote/cluster (Fase 2/4)
│   ├── security/
│   │   ├── nexus-gateway/       # Gateway + Shield (Fase 1)
│   │   ├── nexus-private-access.ts
│   │   └── require-private-admin.ts
│   ├── db/
│   │   ├── nexus-core.ts        # Camada lógica do núcleo
│   │   └── nexus-core-db.ts     # Conexão Prisma isolada (Fase 3)
│   └── global-knowledge/        # CRUD conhecimento global
├── infra/nginx/nexus-core.conf    # Load balancer (Fase 4)
├── docker-compose.stack.yml       # Stack completa
├── prisma/schema.prisma
└── .env.example
```

---

## Painéis e APIs admin

| Recurso | URL |
|---------|-----|
| Gateway Nexus | `/admin/nexus/gateway` |
| Health do core | `GET /api/admin/nexus/gateway/health` |
| Status do cluster | `GET /api/admin/nexus/gateway/cluster` |
| Fila de aprovação | `GET/PATCH /api/admin/nexus/gateway/requests` |
| Auditoria gateway | `GET /api/admin/nexus/gateway/audit` |
| IA Mãe | `/admin/nexus/mother-ai` |
| Global Memory | `/admin/nexus/global-memory` |

---

## Proteções implementadas

| Proteção | Status | Onde |
|----------|--------|------|
| Isolamento IA Mãe / Filhas | ✅ | Gateway + serviço separado |
| Zero Trust (whitelist ops) | ✅ | `nexus-gateway/operations.ts` |
| Nexus Shield | ✅ | `nexus-gateway/shield.ts` + chat |
| Banco separado | ✅ | `NEXUS_CORE_DATABASE_URL` |
| Rede privada (IP/CIDR) | ✅ | `nexus-private-access.ts` |
| Cofre de segredos | ⚠️ | Via env (`NEXUS_CORE_SERVICE_SECRET`); usar Vault em prod |
| Aprovação humana | ✅ | Fila `NexusRequest` + painel gateway |
| Auditoria | ✅ | `GatewayAuditLog`, `AdminAuditLog` |
| Redundância multi-nó | ✅ | Cluster + nginx + failover |
| Criptografia at-rest | ⚠️ | Responsabilidade do PostgreSQL/cloud provider |

---

## Modos de operação recomendados

### Desenvolvimento local

```env
NEXUS_CORE_MODE=embedded
# NEXUS_CORE_DATABASE_URL opcional (usa DATABASE_URL)
```

Tudo in-process. Mais simples para iterar.

### Staging / produção inicial

```env
NEXUS_CORE_MODE=remote
NEXUS_CORE_URL=http://nexus-core-lb:8100
NEXUS_CORE_DATABASE_URL=postgresql://...
NEXUS_ADMIN_ALLOWED_IPS=10.0.0.0/8
NEXUS_CORE_ALLOWED_IPS=10.0.0.0/8
```

Um nó ou LB com um backend.

### Produção escalável

```env
NEXUS_CORE_MODE=remote
NEXUS_CORE_URL=http://nexus-core-lb:8100
NEXUS_CORE_URLS=http://core-1:8101,http://core-2:8102,http://core-3:8103
NEXUS_CORE_DATABASE_URL=postgresql://...
```

Failover client-side + nginx `least_conn`. Banco core gerenciado (RDS, Cloud SQL) com backups automáticos.

---

## O que permanece no SaaS (não migrar para o core)

- Autenticação e multi-tenant (`Organization`, membros)
- Chat e conversas das IAs Filhas
- Billing, planos, marketplace tenant
- `NexusRequest` (FK com organização)
- Conhecimento por tenant (knowledge bases locais)
- Shield no chat (barreira na borda do tenant)

---

## Próximos passos (opcional)

- [ ] Vault externo (AWS Secrets Manager, HashiCorp Vault) para secrets
- [ ] TLS mTLS entre SaaS e Nexus Core
- [ ] Read replicas do `postgres_core`
- [ ] Métricas Prometheus / alertas de quorum
- [ ] Rate limiting por organização no Gateway
- [ ] Testes de carga do cluster (k6 / Artillery)

---

## Referências

- Plano original: [`docto/protecao.txt`](../docto/protecao.txt)
- Isolamento detalhado: [`docto/1. Isolamento Total da IA Mãe.txt`](../docto/1.%20Isolamento%20Total%20da%20IA%20Mãe.txt)
- Variáveis de ambiente: [`.env.example`](.env.example)

---

*Última atualização: junho/2026 — Fases 1–4 implementadas.*
