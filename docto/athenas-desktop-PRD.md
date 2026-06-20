# Athenas Desktop — PRD Unificado

> Documento consolidado a partir de `desktop.txt` e `desktop1.txt`, alinhado à arquitetura Nexus (`nexus-ai/ARCHITECTURE.md`).

**Versão:** 1.0  
**Data:** junho/2026  
**Status:** Proposta para implementação

---

## 1. Resumo executivo

O **Athenas Desktop** transforma a Athenas de uma IA acessada apenas pelo navegador em uma **assistente executiva nativa do Windows**, integrada ao ecossistema **Nexus / IA Mãe / IAs Filhas**.

O cliente percebe a Athenas "morando" na área de trabalho — avatar discreto, voz, comandos rápidos — enquanto toda a inteligência, memória e governança permanecem no servidor, respeitando o isolamento já implementado no Nexus Core.

### Objetivos de negócio

| Objetivo | Indicador de sucesso |
|----------|----------------------|
| Reduzir fricção de acesso ao Nexus | 80% das consultas diárias via Desktop, sem abrir navegador |
| Reforçar percepção de "assistente executiva" | NPS de experiência desktop ≥ 8/10 |
| Manter segurança e governança | Zero bypass do Gateway Nexus; 100% das ações auditadas |
| Diferenciar do Copilot genérico | Comandos contextuais aos módulos do tenant (academia, financeiro, etc.) |

### Não-objetivos (v1)

- Substituir o painel web completo do Nexus
- Processar IA localmente no PC do cliente
- Integração nativa com WhatsApp (fase futura, escopo separado)
- Suporte macOS/Linux na v1

---

## 2. Visão do produto

### Proposta de valor

> "Ao ligar o Windows, a Athenas já está presente — na bandeja, no canto da tela ou por voz — pronta para consultar dados, abrir módulos e executar tarefas do seu negócio, conectada em tempo real à IA Mãe."

### Personas

| Persona | Necessidade | Uso principal |
|---------|-------------|---------------|
| **Gestor de academia** | Respostas rápidas sem abrir o painel | "Quantos clientes novos hoje?", "Abra o financeiro" |
| **Administrador Nexus** | Acesso completo quando necessário | Modo Nexus: relatórios, configurações, aprovações |
| **Operador multi-tarefa** | Assistente enquanto usa outros apps | Avatar flutuante + atalho de teclado |

### Dois modos de operação

```
┌─────────────────────────────────────────────────────────────┐
│                    ATHENAS DESKTOP                          │
├──────────────────────────┬──────────────────────────────────┤
│   MODO ASSISTENTE        │   MODO NEXUS                     │
│   (padrão)               │   (sob demanda)                  │
├──────────────────────────┼──────────────────────────────────┤
│ • Avatar / bandeja       │ • Janela ou navegador embutido   │
│ • Voz e texto            │ • Painéis completos              │
│ • Comandos rápidos       │ • Relatórios e administração     │
│ • Deep links p/ módulos  │ • Configurações do tenant        │
└──────────────────────────┴──────────────────────────────────┘
```

Transição: comando de voz ("Abra o painel completo"), clique no avatar ou atalho.

---

## 3. Arquitetura

### Princípio fundamental

**O cliente desktop é leve. Toda inteligência fica no servidor.**

Isso está alinhado com a arquitetura Nexus existente: IA Filha nunca fala direto com a IA Mãe; tráfego passa pelo Gateway.

```
┌──────────────────────────────────────────────────────────────────┐
│  WINDOWS (cliente)                                               │
│                                                                  │
│  ┌─────────────┐    ┌──────────────────┐    ┌─────────────────┐ │
│  │ Avatar UI   │───►│ Athenas Desktop  │───►│ WebView/Nexus   │ │
│  │ (flutuante) │    │ (Tauri / .NET)   │    │ (Modo Nexus)    │ │
│  └─────────────┘    └────────┬─────────┘    └─────────────────┘ │
│                              │                                   │
│                    STT / TTS local ou cloud                      │
│                    Wake word (fase tardia)                       │
└──────────────────────────────┼───────────────────────────────────┘
                               │ HTTPS + OAuth2 / JWT
                               │ WebSocket (streaming)
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│  NEXUS SaaS (Next.js) — já existente                             │
│                                                                  │
│  POST /api/chat              ← conversa assistente               │
│  POST /api/nexus/gateway     ← solicitações à IA Mãe             │
│  GET  /api/desktop/commands  ← novo: roteamento de comandos      │
│  WS   /api/desktop/stream    ← novo: streaming voz/texto         │
│                                                                  │
│  Nexus Shield + auditoria + multi-tenant                         │
└──────────────────────────────┬───────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│  NEXUS CORE (IA Mãe) — já existente                              │
│  MotherAI · Global Knowledge · Gateway Audit                   │
└──────────────────────────────────────────────────────────────────┘
```

### O que roda onde

| Componente | Local | Justificativa |
|------------|-------|---------------|
| Avatar, bandeja, janela flutuante | Cliente | UX nativa Windows |
| Wake word (fase 4+) | Cliente | Baixa latência, sem enviar áudio contínuo |
| STT (transcrição) | Cliente ou API | Whisper local = privacidade; Deepgram = qualidade |
| TTS (síntese de voz) | API ou cliente | Edge TTS local reduz custo |
| LLM, RAG, memória, agentes | Servidor | Segurança, governança, atualizações centralizadas |
| Autenticação / sessão | Servidor | Tokens revogáveis, audit trail |
| Abrir módulos Nexus | Cliente abre URL/deep link | Servidor retorna rota autorizada |

### Stack recomendada

| Camada | Opção recomendada | Alternativa |
|--------|-------------------|-------------|
| **Shell desktop** | **Tauri 2** (Rust + WebView) | .NET 8 WPF/WinUI |
| **UI Modo Assistente** | React (compartilhado com Nexus) | — |
| **UI Modo Nexus** | WebView → URL do tenant | Electron (mais pesado) |
| **STT MVP** | Whisper.cpp local (pt-BR) | Deepgram API |
| **STT produção** | Deepgram streaming | Azure Speech |
| **TTS** | Edge TTS (grátis) ou ElevenLabs | Azure Neural TTS |
| **Wake word** | OpenWakeWord (fase 4+) | Porcupine (licenciado) |
| **Auth** | OAuth2 PKCE + refresh token | JWT com rotação |
| **Updates** | Tauri updater / Squirrel (.NET) | — |

**Decisão:** Tauri pela leveza (~5–15 MB vs ~150 MB Electron), bandeja nativa e integração Windows. Se a equipe for 100% C#/.NET, WinUI é alternativa válida.

---

## 4. Experiência do usuário

### Fluxo principal (Modo Assistente)

```
1. Windows inicia
2. Athenas.exe sobe minimizado → ícone na bandeja
3. Usuário pressiona Ctrl+Shift+A (MVP) ou fala "Athenas" (fase 4)
4. Janela flutuante aparece com avatar animado
5. Microfone ativo → usuário fala
6. STT transcreve → envia ao Nexus → resposta em texto + TTS
7. Se comando de ação ("Abra financeiro") → deep link abre módulo
8. Janela minimiza ou permanece conforme preferência
```

### Exemplos de interação

| Usuário | Athenas | Ação do sistema |
|---------|---------|-----------------|
| "Athenas" | "Olá Marco, como posso ajudar?" | Ativa janela, TTS |
| "Quantos clientes novos hoje?" | "Hoje foram cadastrados 12 novos clientes." | Query via IA Filha + RAG |
| "Abra o financeiro" | "Abrindo módulo financeiro." | Deep link `https://tenant.nexus.app/financeiro` |
| "Abra o painel completo" | — | Modo Nexus (WebView fullscreen) |

### Avatar flutuante (fase 3+)

- Posição: canto inferior direito (padrão), arrastável
- Estados: idle, escutando, pensando, falando, erro
- Tamanho: 64×64 px (discreto) ou 128×128 px (expandido ao interagir)
- Sempre visível opcional nas configurações

### Bandeja do sistema

- Ícone Athenas permanente
- Menu: Abrir assistente · Modo Nexus · Configurações · Sair
- Indicador: online / offline / atualizando

---

## 5. Requisitos funcionais

### RF-01 — Instalação e inicialização

| ID | Requisito | Prioridade |
|----|-----------|------------|
| RF-01.1 | Instalador MSI/EXE assinado para Windows 10/11 | P0 |
| RF-01.2 | Opção "Iniciar com o Windows" | P0 |
| RF-01.3 | Ícone na área de trabalho e bandeja | P0 |
| RF-01.4 | Atualização automática em background | P1 |

### RF-02 — Autenticação

| ID | Requisito | Prioridade |
|----|-----------|------------|
| RF-02.1 | Login OAuth2 via navegador (PKCE) na primeira execução | P0 |
| RF-02.2 | Refresh token seguro (Windows Credential Manager) | P0 |
| RF-02.3 | Login automático nas próximas sessões | P0 |
| RF-02.4 | Logout remoto / revogação de sessão | P1 |
| RF-02.5 | Suporte multi-tenant (usuário escolhe organização) | P0 |

### RF-03 — Modo Assistente

| ID | Requisito | Prioridade |
|----|-----------|------------|
| RF-03.1 | Janela flutuante acionada por atalho `Ctrl+Shift+A` | P0 |
| RF-03.2 | Chat por texto com IA Filha do tenant | P0 |
| RF-03.3 | Entrada e resposta por voz (STT + TTS) | P1 |
| RF-03.4 | Avatar animado com estados visuais | P2 |
| RF-03.5 | Histórico da sessão atual (não persistido localmente) | P1 |

### RF-04 — Comandos e ações

| ID | Requisito | Prioridade |
|----|-----------|------------|
| RF-04.1 | Abrir módulos Nexus via deep link autorizado | P0 |
| RF-04.2 | Parser de intenções no servidor (não no cliente) | P0 |
| RF-04.3 | Lista de comandos permitidos por role/permissão | P0 |
| RF-04.4 | Abrir URLs externas autorizadas | P2 |
| RF-04.5 | Executar automações registradas no Nexus | P2 |
| RF-04.6 | Abrir programas locais (whitelist) | P3 |

### RF-05 — Modo Nexus

| ID | Requisito | Prioridade |
|----|-----------|------------|
| RF-05.1 | WebView embutida com sessão SSO do desktop | P1 |
| RF-05.2 | Transição Assistente ↔ Nexus sem re-login | P1 |
| RF-05.3 | Atalho dedicado para Modo Nexus | P1 |

### RF-06 — Voz avançada

| ID | Requisito | Prioridade |
|----|-----------|------------|
| RF-06.1 | Wake word "Athenas" / "Olá Athenas" | P2 |
| RF-06.2 | Microfone sempre escutando (apenas wake word, não gravação contínua) | P2 |
| RF-06.3 | Indicador visual quando escuta ativa | P2 |
| RF-06.4 | Push-to-talk como alternativa | P1 |

---

## 6. Requisitos não funcionais

| ID | Categoria | Requisito | Meta |
|----|-----------|-----------|------|
| RNF-01 | Performance | Tempo até janela visível após atalho | < 500 ms |
| RNF-02 | Performance | Latência voz → resposta (STT+API+TTS) | < 3 s (P95) |
| RNF-03 | Recursos | RAM em idle (bandeja) | < 80 MB |
| RNF-04 | Recursos | CPU em idle (sem wake word) | < 1% |
| RNF-05 | Segurança | Comunicação | TLS 1.3 obrigatório |
| RNF-06 | Segurança | Tokens | Nunca em plaintext; Credential Manager |
| RNF-07 | Segurança | Dados locais | Sem cache de conversas sensíveis |
| RNF-08 | Segurança | Ações locais | Whitelist + confirmação para ações destrutivas |
| RNF-09 | Disponibilidade | Modo offline | Mensagem clara; fila de retry para comandos |
| RNF-10 | Compliance | LGPD | Consentimento explícito para microfone; política de retenção |
| RNF-11 | Manutenção | Updates | Assinatura de código; rollback automático |
| RNF-12 | Observabilidade | Logs | Telemetria anônima de erros (Sentry ou similar) |

---

## 7. API Desktop (novos endpoints Nexus)

Endpoints a criar no SaaS (`nexus-ai`), consumidos exclusivamente pelo cliente desktop autenticado.

### Autenticação

```
POST /api/desktop/auth/device
  → Registra device_id, retorna refresh token de longa duração

POST /api/desktop/auth/refresh
  → Renova access token

DELETE /api/desktop/auth/revoke
  → Revoga sessão do device
```

### Conversa e streaming

```
POST /api/desktop/chat
  Body: { message, sessionId?, inputMode: "text"|"voice" }
  → Passa por Nexus Shield + IA Filha do tenant
  → Retorna: { reply, actions?: CommandAction[] }

WS /api/desktop/stream
  → Streaming bidirecional (texto parcial + áudio chunks)
```

### Comandos

```
GET /api/desktop/commands
  → Lista comandos permitidos para o usuário/role

POST /api/desktop/commands/execute
  Body: { intent, params, confirmed?: boolean }
  → Valida permissão → retorna ActionResult

  ActionResult:
    { type: "open_url", url: "..." }
    { type: "open_module", path: "/financeiro" }
    { type: "message", text: "..." }
```

### Configuração

```
GET /api/desktop/config
  → { tenantName, avatarUrl, voiceId, modules[], shortcuts{} }
```

Todos os endpoints devem:
- Validar JWT + tenant + role
- Registrar em audit log
- Respeitar rate limit por organização

---

## 8. Roadmap por fases

### Visão geral

```
Fase 1 ──► Fase 2 ──► Fase 3 ──► Fase 4 ──► Fase 5
(nexus)    (MVP)      (voz)      (avatar)   (OS control)
 ✅          🔲          🔲          🔲          🔲
```

**Fase 1 (Nexus web + IA Mãe)** — ✅ Concluída conforme `ARCHITECTURE.md`

---

### Fase 2 — Athenas Desktop MVP

**Status:** ✅ Implementado (jun/2026)

**Objetivo:** App na bandeja, login, chat por texto, deep links para módulos.

**Duração estimada:** 6–8 semanas

**Entregáveis:**
- `athenas-desktop/` repositório (Tauri 2 + React)
- Endpoints `/api/desktop/auth/*`, `/api/desktop/chat`, `/api/desktop/config`
- Instalador Windows assinado (dev: unsigned)
- Documentação de deploy

**Critérios de aceite:**
- [ ] App inicia com Windows e fica na bandeja
- [ ] Login OAuth2 funciona; sessão persiste após reinício
- [ ] `Ctrl+Shift+A` abre janela flutuante em < 500 ms
- [ ] Usuário envia mensagem de texto e recebe resposta da IA Filha
- [ ] Comando "Abra [módulo]" abre URL correta no navegador padrão
- [ ] Logout limpa credenciais locais
- [ ] RAM idle < 80 MB

---

### Fase 3 — Voz e Modo Nexus

**Status:** 🔶 Base implementada (jun/2026)

**Objetivo:** Entrada/saída por voz; WebView para painel completo.

**Duração estimada:** 6–8 semanas

**Entregáveis:**
- Integração STT (Whisper.cpp ou Deepgram)
- Integração TTS (Edge TTS)
- Push-to-talk e toggle de microfone
- WebView Modo Nexus com SSO
- WebSocket streaming (`/api/desktop/stream`)

**Critérios de aceite:**
- [ ] Usuário fala e recebe transcrição + resposta por voz
- [ ] Latência P95 < 3 s (com Deepgram)
- [ ] Push-to-talk funciona sem wake word
- [ ] "Abra o painel completo" abre WebView autenticada
- [ ] Transição Assistente ↔ Nexus sem re-login
- [ ] Consentimento de microfone exibido na primeira uso

---

### Fase 4 — Avatar e wake word

**Status:** 🔶 Avatar implementado; wake word pendente

**Objetivo:** Presença visual permanente; ativação por "Athenas".

**Duração estimada:** 8–10 semanas

**Entregáveis:**
- Avatar flutuante arrastável (always-on-top)
- Animações de estado (idle, listening, thinking, speaking)
- Wake word engine (OpenWakeWord custom "athenas")
- Configurações: posição, tamanho, visibilidade

**Critérios de aceite:**
- [ ] Avatar visível no canto da tela (configurável)
- [ ] Wake word "Athenas" ativa assistente em ambiente silencioso (≥ 90% precisão)
- [ ] Falsos positivos < 2 por hora em uso normal
- [ ] CPU idle com wake word < 5%
- [ ] Avatar anima corretamente em cada estado
- [ ] Usuário pode desativar wake word e usar só atalho

---

### Fase 5 — Controle do Windows e automações

**Status:** 🔶 API pronta; executor local pendente

**Objetivo:** Ações locais controladas; integração profunda com o OS.

**Duração estimada:** 10–12 semanas

**Entregáveis:**
- Executor de comandos locais (whitelist)
- Abertura de programas e arquivos autorizados
- Integração com automações Nexus (webhooks locais)
- Confirmação explícita para ações sensíveis
- Endpoint `/api/desktop/commands/execute` completo

**Critérios de aceite:**
- [ ] "Abra Excel" abre app se estiver na whitelist do tenant
- [ ] Ações destrutivas exigem confirmação por voz ou clique
- [ ] Todas as ações locais registradas no audit log do Nexus
- [ ] Nenhuma ação executada fora da whitelist
- [ ] Automações Nexus disparam scripts locais autorizados

**Fora de escopo v1:** WhatsApp, e-mail nativo, controle total do sistema.

---

## 9. Backlog detalhado

### Legenda

| Prioridade | Significado |
|------------|-------------|
| P0 | Bloqueante para a fase |
| P1 | Importante, mesma fase |
| P2 | Desejável, pode slippar |
| P3 | Futuro |

| Estimativa | Tamanho |
|------------|---------|
| S | 1–2 dias |
| M | 3–5 dias |
| L | 1–2 semanas |
| XL | 2+ semanas |

---

### Epic E1 — Infraestrutura desktop (Fase 2)

| ID | Tarefa | P | Est. | Dep. |
|----|--------|---|------|------|
| E1-01 | Scaffold projeto Tauri 2 + React + TypeScript | P0 | M | — |
| E1-02 | System tray icon + menu contexto | P0 | S | E1-01 |
| E1-03 | Auto-start com Windows (registro) | P0 | S | E1-02 |
| E1-04 | Janela flutuante frameless + always-on-top | P0 | M | E1-01 |
| E1-05 | Atalho global `Ctrl+Shift+A` | P0 | S | E1-04 |
| E1-06 | Single instance (não abrir duplicado) | P1 | S | E1-01 |
| E1-07 | Pipeline CI: build Windows + artefato | P0 | M | E1-01 |
| E1-08 | Tauri updater configurado | P1 | M | E1-07 |

---

### Epic E2 — Autenticação (Fase 2)

| ID | Tarefa | P | Est. | Dep. |
|----|--------|---|------|------|
| E2-01 | `POST /api/desktop/auth/device` no Nexus | P0 | M | — |
| E2-02 | OAuth2 PKCE flow no Tauri (browser redirect) | P0 | L | E2-01 |
| E2-03 | Armazenar tokens no Windows Credential Manager | P0 | M | E2-02 |
| E2-04 | Refresh automático de token | P0 | M | E2-03 |
| E2-05 | Tela de seleção de organização/tenant | P0 | M | E2-02 |
| E2-06 | Logout + revogação remota | P1 | S | E2-04 |
| E2-07 | Tela "sessão expirada" com re-login | P1 | S | E2-04 |

---

### Epic E3 — Chat assistente (Fase 2)

| ID | Tarefa | P | Est. | Dep. |
|----|--------|---|------|------|
| E3-01 | `POST /api/desktop/chat` (wrapper do `/api/chat`) | P0 | M | E2-01 |
| E3-02 | UI de chat (input, bubbles, loading) | P0 | M | E1-04 |
| E3-03 | Integração chat ↔ API com auth header | P0 | S | E3-01, E2-04 |
| E3-04 | `GET /api/desktop/config` (tenant, avatar, módulos) | P0 | M | E2-01 |
| E3-05 | Exibir nome do usuário e tenant na janela | P1 | S | E3-04 |
| E3-06 | Tratamento offline / retry | P1 | M | E3-03 |
| E3-07 | Indicador de conexão (online/offline) | P1 | S | E3-06 |

---

### Epic E4 — Comandos e deep links (Fase 2)

| ID | Tarefa | P | Est. | Dep. |
|----|--------|---|------|------|
| E4-01 | Parser de intenções no servidor (intent → action) | P0 | L | E3-01 |
| E4-02 | Mapeamento módulos → URLs por tenant | P0 | M | E4-01 |
| E4-03 | `ActionResult type: open_url` no cliente | P0 | S | E4-01 |
| E4-04 | Comandos: "Abra financeiro", "Abra academia", etc. | P0 | M | E4-02, E4-03 |
| E4-05 | `GET /api/desktop/commands` (lista por role) | P1 | M | E4-01 |
| E4-06 | Audit log de comandos executados | P0 | M | E4-01 |
| E4-07 | Rate limit por org nos endpoints desktop | P1 | S | E2-01 |

---

### Epic E5 — Voz STT/TTS (Fase 3)

| ID | Tarefa | P | Est. | Dep. |
|----|--------|---|------|------|
| E5-01 | Avaliar Whisper.cpp vs Deepgram (POC) | P0 | M | — |
| E5-02 | Integrar STT escolhido no Tauri | P0 | L | E5-01 |
| E5-03 | Integrar Edge TTS para resposta falada | P0 | M | E5-02 |
| E5-04 | UI: botão microfone + indicador gravando | P0 | S | E5-02 |
| E5-05 | Push-to-talk (segurar tecla) | P1 | M | E5-04 |
| E5-06 | Toggle "modo voz" vs "modo texto" | P1 | S | E5-04 |
| E5-07 | Consentimento LGPD microfone (primeira execução) | P0 | S | E5-04 |
| E5-08 | `WS /api/desktop/stream` para streaming | P1 | L | E3-01 |

---

### Epic E6 — Modo Nexus WebView (Fase 3)

| ID | Tarefa | P | Est. | Dep. |
|----|--------|---|------|------|
| E6-01 | WebView Tauri com URL do tenant | P0 | M | E2-04 |
| E6-02 | Injetar sessão/cookies SSO na WebView | P0 | L | E6-01 |
| E6-03 | Comando "Abra painel completo" → Modo Nexus | P0 | S | E6-02 |
| E6-04 | Atalho e botão para alternar modos | P1 | S | E6-03 |
| E6-05 | Navegação back/forward na WebView | P2 | S | E6-01 |

---

### Epic E7 — Avatar flutuante (Fase 4)

| ID | Tarefa | P | Est. | Dep. |
|----|--------|---|------|------|
| E7-01 | Janela transparente always-on-top (avatar) | P0 | M | E1-04 |
| E7-02 | Sprite/animação Lottie ou sequência PNG | P0 | M | E7-01 |
| E7-03 | Estados: idle, listening, thinking, speaking, error | P0 | M | E7-02 |
| E7-04 | Drag & drop para reposicionar | P0 | S | E7-01 |
| E7-05 | Persistir posição em config local | P1 | S | E7-04 |
| E7-06 | Clique no avatar abre janela assistente | P0 | S | E7-01 |
| E7-07 | Config: mostrar/ocultar avatar | P1 | S | E7-01 |

---

### Epic E8 — Wake word (Fase 4)

| ID | Tarefa | P | Est. | Dep. |
|----|--------|---|------|------|
| E8-01 | POC OpenWakeWord com modelo custom "athenas" | P0 | L | — |
| E8-02 | Integrar wake word engine no Tauri (Rust) | P0 | XL | E8-01 |
| E8-03 | Ativar assistente ao detectar wake word | P0 | M | E8-02, E5-04 |
| E8-04 | Ajuste de sensibilidade nas configurações | P1 | M | E8-02 |
| E8-05 | Testes de falsos positivos em ambientes reais | P0 | L | E8-03 |
| E8-06 | Fallback: desativar wake word, usar atalho | P0 | S | E8-02 |

---

### Epic E9 — Controle Windows (Fase 5)

| ID | Tarefa | P | Est. | Dep. |
|----|--------|---|------|------|
| E9-01 | `POST /api/desktop/commands/execute` completo | P0 | L | E4-01 |
| E9-02 | Whitelist de apps por tenant (admin Nexus) | P0 | M | E9-01 |
| E9-03 | Executor: abrir programa (`ShellExecute`) | P0 | M | E9-02 |
| E9-04 | Executor: abrir arquivo/caminho autorizado | P1 | M | E9-02 |
| E9-05 | Confirmação por voz/clique para ações sensíveis | P0 | M | E9-03 |
| E9-06 | Audit log de ações locais → Nexus | P0 | M | E9-03 |
| E9-07 | Webhook local para automações Nexus | P2 | L | E9-01 |
| E9-08 | Documentação de segurança para admins | P0 | M | E9-02 |

---

### Epic E10 — Qualidade e release (transversal)

| ID | Tarefa | P | Est. | Fase |
|----|--------|---|------|------|
| E10-01 | Testes E2E do fluxo login → chat → comando | P0 | M | 2 |
| E10-02 | Assinatura de código (certificado EV) | P0 | M | 2 |
| E10-03 | Telemetria de erros (Sentry) | P1 | S | 2 |
| E10-04 | Documentação usuário final | P1 | M | 2 |
| E10-05 | Testes de latência voz E2E | P0 | M | 3 |
| E10-06 | Pentest endpoints `/api/desktop/*` | P0 | L | 3 |
| E10-07 | Beta fechado com 5–10 clientes | P0 | L | 3 |
| E10-08 | GA release Fase 2+3 | P0 | M | 3 |

---

## 10. Segurança e governança

### Alinhamento com Nexus existente

| Princípio Nexus | Como o Desktop respeita |
|-----------------|-------------------------|
| IA Filha não acessa IA Mãe diretamente | Desktop fala só com SaaS; Gateway unchanged |
| Nexus Shield | Todo input passa por Shield antes do LLM |
| Zero Trust | JWT + tenant + role em cada request |
| Aprovação humana | Comandos críticos seguem fila `NexusRequest` |
| Auditoria | `GatewayAuditLog` + novo `DesktopActionLog` |

### Modelo de permissões (comandos)

```
role: member     → chat, consultas, abrir módulos básicos
role: admin      → + relatórios, configurações tenant
role: superadmin → + aprovações Gateway, global knowledge
```

Comandos locais (abrir apps) exigem flag explícita no tenant: `desktop.localActionsEnabled`.

### Dados no cliente

| Dado | Armazenamento | Retenção |
|------|---------------|----------|
| Access/refresh token | Credential Manager | Até logout/revogação |
| Preferências UI | `%APPDATA%/Athenas/config.json` | Permanente |
| Histórico de chat | **Não persistir** | Só memória da sessão |
| Modelo wake word | Bundle do app | Permanente |
| Logs de debug | Rotating file, 7 dias | Auto-limpeza |

---

## 11. Riscos e mitigações

| Risco | Impacto | Prob. | Mitigação |
|-------|---------|-------|-----------|
| Wake word com muitos falsos positivos | Alto | Média | Push-to-talk no MVP; wake word opt-in |
| Latência de voz inaceitável | Alto | Média | Deepgram streaming; feedback visual "pensando" |
| Whisper local lento em PCs fracos | Médio | Alta | Fallback cloud; detecção de hardware |
| Abuso de comandos locais | Alto | Baixa | Whitelist + confirmação + audit |
| Certificado de code signing caro | Médio | Alta | Cert EV no GA; unsigned em beta |
| WebView SSO complexo | Médio | Média | Cookie injection ou token na URL com TTL curto |
| Conflito com antivírus | Médio | Média | Assinatura EV + reputação Microsoft SmartScreen |

---

## 12. Métricas e KPIs

| Métrica | Como medir | Meta (6 meses pós-GA) |
|---------|------------|------------------------|
| Adoção | Instalações ativas / tenants elegíveis | 40% |
| Engajamento diário | Sessões desktop / DAU total | 60% |
| Comandos vs chat | Ratio comandos/ mensagens | 30% comandos |
| Latência voz P95 | Telemetria cliente | < 3 s |
| Crash-free sessions | Sentry | > 99.5% |
| NPS desktop | Pesquisa in-app | ≥ 8 |

---

## 13. Estrutura de repositório proposta

```
Projetos/IA/
├── nexus-ai/                    # SaaS existente + novos endpoints desktop
│   └── src/app/api/desktop/
│       ├── auth/
│       ├── chat/
│       ├── commands/
│       └── config/
│
└── athenas-desktop/             # Novo repositório (ou pasta sibling)
    ├── src-tauri/               # Rust: tray, shortcuts, wake word, OS
    ├── src/                     # React: UI assistente, avatar, chat
    ├── assets/                  # Avatar, ícones, sons
    └── docs/
```

---

## 14. Próximos passos imediatos

1. ~~**Aprovar stack:** Tauri vs .NET~~ → Tauri escolhido
2. ~~**Criar repo `athenas-desktop`** com scaffold E1-01~~ → ✅
3. ~~**Implementar E2 + E3** para MVP Fase 2~~ → ✅
4. **Instalar Rust** e testar `npm run tauri:dev`
5. **Rodar migration:** `npx prisma db push` no nexus-ai
6. **Spike wake word** OpenWakeWord (Fase 4)
7. **Assinatura de código** para instalador Windows (E10-02)

---

## Referências

- Conceito original: [`docto/desktop.txt`](desktop.txt), [`docto/desktop1.txt`](desktop1.txt)
- Arquitetura Nexus: [`nexus-ai/ARCHITECTURE.md`](../nexus-ai/ARCHITECTURE.md)
- Identidade Athenas: [`docto/Blibioteca/# ATHENAS IA MÃE — IDENTIDADE OFICI.txt`](Blibioteca/%23%20ATHENAS%20IA%20M%C3%83E%20%E2%80%94%20IDENTIDADE%20OFICI.txt)
- Proteção IA Mãe: [`docto/protecao.txt`](protecao.txt)

---

*Documento gerado em junho/2026 — PRD v1.0*
