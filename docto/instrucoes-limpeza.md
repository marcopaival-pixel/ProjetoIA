# Procedimento de Limpeza do Repositório Git - Nexus AI

Este documento detalha o processo de limpeza e otimização do repositório para evitar o envio de arquivos temporários, relatórios locais e credenciais dinâmicas de teste para o GitHub.

## 1. O que foi limpo/removido do Git
Os seguintes itens foram retirados da árvore de rastreamento do Git (sem excluí-los do disco local):
*   `playwright-report/` - Relatórios de testes locais do Playwright.
*   `test-results/` - Arquivos e capturas de tela das execuções de testes.
*   `e2e/.auth/*.json` - Tokens de sessão gerados para impersonar usuários de teste.

## 2. Atualizações no `.gitignore`
Para evitar que novos arquivos temporários voltem a ser rastreados, adicionamos as seguintes regras ao arquivo `.gitignore` do projeto:
```gitignore
# playwright
/playwright-report/
/test-results/
/e2e/.auth/*.json

# local development scratch files
/scratch/
```

## 3. Comandos Executados para Limpeza
1. **Desassociar os arquivos do rastreamento**:
   ```bash
   git rm --cached -r playwright-report/
   git rm --cached -r test-results/
   git rm --cached e2e/.auth/*.json
   ```
2. **Atualizar o `.gitignore`**.
3. **Commitar as alterações**:
   ```bash
   git add .gitignore
   git commit -m "chore: limpar arquivos temporários e atualizar gitignore"
   ```
