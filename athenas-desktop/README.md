# Athenas Desktop

Assistente executiva nativa do Windows, conectada ao ecossistema Nexus / IA Mãe.

## Pré-requisitos

- Node.js 20+
- [Rust](https://rustup.rs/) (para build Tauri nativo)
- Nexus AI rodando (`npm run dev` em `../nexus-ai`)

## Desenvolvimento

### Modo web (sem Rust)

```bash
npm install
npm run dev
```

Abre em `http://localhost:1420` — útil para testar UI e API.

Configure `.env`:

```env
VITE_NEXUS_URL=http://localhost:3000
```

### Modo Tauri (Windows nativo)

**Pré-requisito:** Visual Studio Build Tools 2022 com workload **Desktop development with C++** (provê `link.exe`).

Instalação rápida:
```powershell
winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

Depois reinicie o PC (ou abra um terminal com ambiente MSVC).

```bash
npm install
npm run tauri:dev
```

Ou use o script `.cmd` (nao depende da politica de execucao do PowerShell):

```cmd
dev-tauri.cmd
```

Ou via npm:

```cmd
npm run tauri:dev:win
```

Alternativa PowerShell (sem alterar politica do sistema):

```powershell
powershell -ExecutionPolicy Bypass -File .\dev-tauri.ps1
```

## Build produção

Dois instaladores (mesmo código, canais diferentes):

| Canal | Comando | Público |
|-------|---------|---------|
| **Client (IA Filha)** | `npm run tauri:build:client` | Painel do cliente |
| **Mother (IA Mãe)** | `npm run tauri:build:mother` | Painel super admin |

Publicar ambos no Nexus:

```cmd
build-and-publish.cmd
```

Copia os `.exe` para `nexus-ai/public/downloads/` para download nos painéis.

Instaladores gerados em `src-tauri/target/release/bundle/nsis/`.

Incluem bootstrapper do **WebView2** (dependência Windows).

## Fases implementadas

| Fase | Status | Recursos |
|------|--------|----------|
| 2 — MVP | ✅ | Bandeja, login, chat texto, deep links |
| 3 — Voz | 🔶 | Push-to-talk, TTS via Web Speech API |
| 4 — Avatar | 🔶 | Avatar flutuante com estados |
| 5 — OS | 🔶 | Estrutura para ações locais (whitelist) |

## Atalhos

| Atalho | Ação |
|--------|------|
| `Ctrl+Shift+A` | Abrir assistente |
| `Ctrl+Shift+N` | Modo Nexus |
| `Ctrl+Space` | Push-to-talk (segurar) |

## API Nexus

Endpoints consumidos:

- `POST /api/desktop/auth/device` — login
- `POST /api/desktop/chat` — conversa
- `GET /api/desktop/config` — configuração
- `POST /api/desktop/commands` — executar comando
- `GET /api/desktop/health` — health check

Documentação completa: [`../docto/athenas-desktop-PRD.md`](../docto/athenas-desktop-PRD.md)
