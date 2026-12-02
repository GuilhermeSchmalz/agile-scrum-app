# Roadmap de Próximos Refinamentos — Agile Scrum App

Este documento registra os refinamentos técnicos, melhorias de UX e novas funcionalidades planejadas para as próximas iterações após a entrega do MVP (`US-01` a `US-12`).

---

## Fase v1.1 — Polimento, Qualidade & Produtividade (Curto Prazo)

### 1. Dados de Exemplo & Onboarding
- [ ] **Script de Seed (`backend/prisma/seed.ts`):** Popular um workspace de demonstração com baseline calibrada, 4 membros com diferentes coeficientes de foco, 1 sprint em planejamento, 1 sprint ativa e backlog realista para testes rápidos e apresentações.
- [ ] **Checklist de Onboarding na Primeira Entrada:** Guiar o usuário recém-cadastrado nos 3 passos iniciais (*1. Calibrar Baseline → 2. Cadastrar Time → 3. Criar Primeira Sprint*).

### 2. Refinamentos de UX nas Cerimônias
- [ ] **Reordenação Drag-and-Drop no Backlog (`@dnd-kit/sortable`):** Além dos botões subir/descer, permitir arrastar verticalmente para priorizar o Backlog.
- [ ] **Drawer/Modal de Detalhes da Task:** Permitir editar descrição longa (suporte a Markdown), histórico de mudanças e adicionar links externos (ex.: PR do GitHub, card do Jira).
- [ ] **Filtro por Membro na Sprint Planning:** Clicar na barra individual de um membro para filtrar/destacar apenas as tasks atribuídas a ele na coluna da Sprint.
- [ ] **Alerta Sonoro/Visual no Timer da Daily:** Aviso discreto ao faltar 1 minuto e ao zerar o cronômetro de 15 minutos, com opção de editar o tempo do timebox.
- [ ] **Dark Mode:** Alternador claro/escuro com alto contraste para uso prolongado em salas de reunião.

### 3. Gestão de Workspaces & Limpeza Técnica
- [ ] **Seletor e Criação de Múltiplos Workspaces:** Permitir que o mesmo usuário crie/alterne entre vários times/squads na barra lateral.
- [ ] **Limpeza de Código Legado:** Remover `frontend/src/views/pages/ModulePlaceholderView.tsx` (não utilizado após conclusão do Épico 5).
- [ ] **Testes de Integração & E2E:** Adicionar testes de integração HTTP na API (com banco de teste isolado) e suíte E2E com Playwright cobrindo cadastro → baseline → planning → daily → review → retro.

---

## Fase v2.0 — Autenticação Social, Colaboração em Tempo Real & Permissões

- [ ] **OAuth (Google & GitHub):** Aproveitar a tabela `auth_accounts` já modelada no Prisma para login social sem migração destrutiva.
- [ ] **Recuperação de Senha & Refresh Token:** Fluxo de esqueci minha senha por e-mail e rotação de refresh tokens.
- [ ] **Convite de Membros & RBAC Granular:** Convite por e-mail/link para entrar no workspace com papéis diferenciados (`OWNER`, `SCRUM_MASTER`, `PO`, `MEMBER`, `VIEWER`).
- [ ] **Planning Poker Multiplayer em Tempo Real (WebSockets):** Sessão sincronizada por task com cartas ocultas (escala configurada pela Baseline), revelação simultânea, discussão de divergências e gravação direta da estimativa acordada.
- [ ] **Atualização Colaborativa em Tempo Real:** Sincronização via WebSockets/SSE para múltiplos membros editarem a Daily e a Retrospectiva simultaneamente (com opção de cartões anônimos na Retrospectiva e votação por pontos nos tópicos).

---

## Fase v2.1 — Métricas, Calibração Inteligente & Integrações

- [ ] **Gráficos de Burndown & Burnup Diário:** Registrar snapshots diários de pontos restantes da sprint ativa para plotar o progresso real vs. linha ideal.
- [ ] **Histórico de Velocity & Previsibilidade:** Gráfico comparando **Capacidade × Planejado × Entregue** nas últimas N sprints, com média móvel de Velocity e taxa de carry-over.
- [ ] **Calibração Assistida da Baseline & Foco:** Sugerir ajustes no coeficiente de foco ou na razão `horas/ponto` com base na média real de entrega das últimas sprints concluídas.
- [ ] **Exportação de Relatórios:** Exportar resumo da Sprint Review e atas da Retrospectiva em **Markdown** e **PDF**.
- [ ] **Integrações Externas:**
  - Sincronização bidirecional de tasks com **Jira**, **GitHub Issues**, **Azure DevOps** e **Linear**.
  - Notificações e resumos automáticos de impedimentos/encerramento de sprint via webhook no **Slack** e **Microsoft Teams**.

---

## Fase v2.2 — Cloud, Segurança & Produção (AWS Aurora PostgreSQL)

- [ ] **Infraestrutura como Código (Terraform / AWS CDK):** Provisionamento de **AWS Aurora PostgreSQL Serverless v2**, **RDS Proxy**, **Secrets Manager** e VPC segura.
- [ ] **Pipeline CI/CD (GitHub Actions):** Execução automática de `vitest`, `tsc`, `vite build`, verificação de vulnerabilidades e `prisma migrate deploy` controlado por ambiente (staging/produção).
- [ ] **Hardening & Observabilidade:** Rate limiting nas rotas de autenticação, proteção CSRF dedicada, logs estruturados em JSON (Pino), métricas Prometheus/CloudWatch e endpoints separados de liveness/readiness.
