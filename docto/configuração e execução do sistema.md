# Configuração e Execução do Sistema Nexus & Athenas Desktop

Este documento detalha o processo completo para configurar, executar e testar o ecossistema Nexus AI (SaaS/Core) e a assistente Athenas Desktop.

---

## 1. Requisitos do Sistema

Antes de iniciar, certifique-se de ter instalado:
* **Node.js 20+** e **npm**
* **PostgreSQL** (rodando localmente ou via Docker na porta `5433` conforme configuração padrão)
* **Rust & Cargo** (necessários apenas para compilar/executar o client nativo Tauri)
* **VS Build Tools 2022** (com suporte a C++ para compilação nativa no Windows)

---

## 2. Execução do Servidor Backend (`nexus-ai`)

O `nexus-ai` é o servidor SaaS Next.js que hospeda a lógica de multi-tenancy, as IAs Filhas, e gerencia as conexões com o Nexus Core (IA Mãe).

### Passo a Passo:

1. **Acessar o diretório**:
   ```bash
   cd c:\Projetos\IA\nexus-ai
   ```

2. **Instalar dependências**:
   ```bash
   npm install
   ```

3. **Configurar as Variáveis de Ambiente**:
   Verifique se o arquivo `.env` (ou `.env.local`) contém a string de conexão correta com o banco PostgreSQL. Por padrão:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5433/nexusai"
   NEXTAUTH_SECRET="your-secret-key-change-in-production"
   OPENAI_API_KEY="sk-proj-..."
   ```

4. **Sincronizar o Banco de Dados (Prisma)**:
   ```bash
   npx prisma db push
   ```

5. **Iniciar o Servidor em Desenvolvimento**:
   ```bash
   npm run dev
   ```
   O servidor estará ativo em [http://localhost:3000](http://localhost:3000).

6. **Iniciar o Nexus Core (Opcional - se remoto)**:
   Se estiver usando `NEXUS_CORE_MODE=remote`, execute em outro terminal:
   ```bash
   npm run dev:core
   ```

---

## 3. Execução da Assistente Client (`athenas-desktop`)

O `athenas-desktop` é a interface nativa desenvolvida em Tauri (Rust + React) que roda na bandeja do sistema do Windows.

### Passo a Passo:

1. **Acessar o diretório**:
   ```bash
   cd c:\Projetos\IA\athenas-desktop
   ```

2. **Instalar dependências**:
   ```bash
   npm install
   ```

3. **Executar em Modo Web (Sem Rust/Tauri)**:
   Ideal para testar rapidamente a interface de chat e chamadas de API no navegador:
   ```bash
   npm run dev
   ```
   Acesse em [http://localhost:1420](http://localhost:1420).

4. **Executar em Modo Nativo (Tauri/Windows)**:
   Executa o aplicativo diretamente como janela nativa na bandeja do Windows:
   * **PowerShell**:
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\dev-tauri.ps1
     ```
   * **Prompt de Comando (CMD)**:
     ```cmd
     dev-tauri.cmd
     ```
   * **NPM**:
     ```bash
     npm run tauri:dev:win
     ```

---

## 4. Credenciais de Teste

Para realizar o login tanto na interface Web quanto no app Desktop, utilize as credenciais padrão de desenvolvimento:

### A. Conta Super Admin (Painel Nexus Admin / Canal MOTHER / IA Mãe)
Permite gerenciar o ecossistema global, analisar auditorias do gateway, verificar as IAs filhas e gerenciar o conhecimento global.
* **E-mail**: `admin@nexus.ai`
* **Senha**: `E2eTest123!`

### B. Conta Owner (Painel do Cliente / Canal CHILD / IA Filha)
Permite acessar o chat da IA Filha específica do cliente, simular interações e visualizar dados locais da organização.
* **E-mail**: `owner@e2e.test`
* **Senha**: `E2eTest123!`

---

## 5. Fluxo de Teste Sugerido

1. **Login no Painel**:
   Acesse [http://localhost:3000/login](http://localhost:3000/login) com o e-mail `admin@nexus.ai` e senha `E2eTest123!`.
2. **Iniciar o Desktop**:
   Abra o Athenas Desktop nativo. Faça o login com a conta `admin@nexus.ai` se configurado no canal **MOTHER** (IA Mãe), ou `owner@e2e.test` no canal **CHILD** (IA Filha).
3. **Descoberta de Capacidades**:
   Pergunte: *"Athenas, como você pode me ajudar hoje?"*
   * A IA deve retornar um resumo contendo a agenda simulada, número de tarefas pendentes do painel, status de treinamento da IA Filha, dados de sono simulados e atualização disponível.

---

## 6. Resolução de Problemas (Troubleshooting)

### Porta 3000 já está em uso (Port 3000 is in use)
Se você receber a mensagem de que a porta `3000` já está em uso por outro processo Next.js ou Node.js em segundo plano, você pode liberar a porta usando os seguintes comandos:

#### A. No PowerShell (Recomendado)
Para derrubar de forma forçada todos os processos ativos do Node.js:
```powershell
Stop-Process -Name node -Force
```

#### B. No Prompt de Comando (CMD)
Para derrubar todos os processos ativos do Node.js:
```cmd
taskkill /f /im node.exe
```
*(Nota: Se executar o `taskkill` no PowerShell, utilize aspas para evitar erros de sintaxe: `taskkill "/f" "/im" "node.exe"`).*

#### C. Derrubar um Processo Específico por ID (PID)
Caso queira derrubar apenas o processo específico informado no console do Next.js (ex: PID `21560`):
* **CMD**:
  ```cmd
  taskkill /PID 21560 /F
  ```
* **PowerShell**:
  ```powershell
  taskkill "/PID" "21560" "/F"
  ```

