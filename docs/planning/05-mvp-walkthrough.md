# Walkthrough — Inicialização do `agile-scrum-app`

Os dois projetos separados em arquitetura **Model-View-Controller (MVC)**, o **PostgreSQL 16 via Docker Compose** (compatível com **AWS Aurora PostgreSQL**) e toda a documentação do MVP foram criados e validados em `C:\Users\guilh\OneDrive\Documentos\Projects\agile-scrum-app`.

---

## O que foi criado

### 1. Raiz, Infraestrutura e Documentação
- [docker-compose.yml](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docker-compose.yml) e [.env.example](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/.env.example) — Container `postgres:16-alpine` com volume persistente e healthcheck, preparado para futura migração ao AWS Aurora PostgreSQL.
- [README.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/README.md) — Guia de arquitetura MVC, execução local e instruções de conexão SSL/RDS Proxy para AWS Aurora.
- [PRD.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docs/PRD.md) — Requisitos Funcionais (`RF-01` a `RF-22`), Regras de Negócio (`RN-01` a `RN-06`) e Requisitos Não Funcionais (`RNF-01` a `RNF-07`).
- [USER_STORIES.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docs/USER_STORIES.md) — Histórias de Usuário (`US-01` a `US-12`) com critérios de aceitação detalhados.

### 2. Projeto Backend MVC (`backend/`)
- **Schema & Banco:** [schema.prisma](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/prisma/schema.prisma) — 11 tabelas relacionais (`User`, `AuthAccount` OAuth-ready, `Workspace`, `WorkspaceMembership`, `EffortBaseline`, `TeamMember`, `Sprint`, `SprintMemberCapacity`, `Task`, `Impediment`, `RetroCard`) com tipos padrão PostgreSQL/Aurora (`UUID`, `DECIMAL`, `ENUM`) e índices compostos.
- **Model (Domínio):** [capacityCalculator.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/capacityCalculator.ts) e [capacityCalculator.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/capacityCalculator.test.ts) — Motor puro de cálculo implementando `RN-01` a `RN-06` (horas brutas, horas focadas, conversão via tabela `EffortBaseline` + fallback linear, override manual, capacidade consolidada, **barras individuais por membro**, alertas `UNDER`/`OPTIMAL`/`OVERLOADED` e Velocity).
- **View (Serializers):** [httpView.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/views/httpView.ts) — Contrato JSON padronizado de sucesso e erro.
- **Controller, Routes & Middlewares:** [healthController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/controllers/healthController.ts), [index.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/routes/index.ts), [errorHandler.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/middlewares/errorHandler.ts), [app.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/app.ts) e [server.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/server.ts).

### 3. Projeto Frontend MVC (`frontend/`)
- **Models:** [types.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/types.ts), [apiClient.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/apiClient.ts), [capacityModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/capacityModel.ts) e [capacityModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/capacityModel.test.ts).
- **Controllers:** [usePlanningController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/usePlanningController.ts), [useAppNavigationController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useAppNavigationController.ts) e [useHealthController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useHealthController.ts).
- **Views:** [AppLayoutView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/layouts/AppLayoutView.tsx), [CapacityBarView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/components/CapacityBarView.tsx) (acessível com cor + ícone + percentual), [PlanningView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/PlanningView.tsx) (preview interativo da Sprint Planning com barra total e barras individuais por membro), [LoginView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/LoginView.tsx) e [App.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/App.tsx).

---

## Épico 1 Concluído — `US-01` (Auth + Workspace) e `US-02` (Baseline & Foco)

### Backend MVC (`backend/src/`)
- **Autenticação & Workspace (`US-01`):**
  - [authModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/authModel.ts) — Validação Zod (`registerSchema`, `loginSchema`), hash `bcryptjs`, JWT e criação transacional de `User` + `Workspace` + `WorkspaceMembership (OWNER)` + `EffortBaseline` Fibonacci padrão.
  - [authView.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/views/authView.ts) — Serializer seguro de sessão (omite `passwordHash`).
  - [authMiddleware.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/middlewares/authMiddleware.ts) — Middleware `requireAuth` lendo JWT do cookie `HttpOnly` `agile_scrum_token`.
  - [authController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/controllers/authController.ts) e [authRoutes.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/routes/authRoutes.ts) — Rotas `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` e `GET /auth/me`.
- **Baseline Pontos × Horas & Coeficientes de Foco (`US-02`):**
  - [baselineModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/baselineModel.ts) — Validação de faixa de foco (`0.10..1.00`), rejeição de Story Points duplicados, autorização por membership e atualização transacional recalculando apenas Backlog e Sprints em `PLANNING` (preservando snapshots de `ACTIVE`/`COMPLETED` — `RN-05`).
  - [baselineView.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/views/baselineView.ts) — Conversão de `Decimal` para número, ordenação crescente e prévia de capacidade padrão por membro.
  - [baselineController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/controllers/baselineController.ts), [workspaceRoutes.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/routes/workspaceRoutes.ts) e [index.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/routes/index.ts) — Rotas `GET/PUT /workspaces/:workspaceId/baseline` e `POST /workspaces/:workspaceId/baseline/reset`.
- **Testes Unitários:** [authModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/authModel.test.ts) (5 testes) e [baselineModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/baselineModel.test.ts) (4 testes).

### Frontend MVC (`frontend/src/`)
- **Models:** [types.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/types.ts), [authModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/authModel.ts), [baselineModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/baselineModel.ts) e [baselineModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/baselineModel.test.ts) (2 testes).
- **Controllers:** [useAuthController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useAuthController.ts) e [useBaselineController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useBaselineController.ts).
- **Views:** [ProtectedRouteView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/components/ProtectedRouteView.tsx), [LoginView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/LoginView.tsx) (abas Entrar / Criar Conta), [BaselineSettingsView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/BaselineSettingsView.tsx) (parâmetros, slider de foco, prévia ao vivo e tabela editável), [AppLayoutView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/layouts/AppLayoutView.tsx) (workspace ativo, usuário e logout) e [App.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/App.tsx).

---

## Épico 2 Concluído — `US-03` (Membros), `US-04` (Capacidade por Sprint) e Base `US-05` (Sprints)

### Backend MVC (`backend/src/`)
- **Membros do Time (`US-03`):**
  - [memberModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/memberModel.ts), [memberView.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/views/memberView.ts) e [memberController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/controllers/memberController.ts) — CRUD + inativação/reativação preservando histórico (`RN-03`), com herança opcional do coeficiente de foco do workspace e prévia de capacidade padrão.
- **Sprints & Capacidade por Sprint (`US-04` / `US-05`):**
  - [sprintModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/sprintModel.ts), [sprintView.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/views/sprintView.ts) e [sprintController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/controllers/sprintController.ts) — Cálculo automático de dias úteis (`countBusinessDays`), pré-alocação transacional de todos os membros ativos ao criar Sprint, ajuste individual de disponibilidade/foco/override manual em sprints `PLANNING` e bloqueio de alterações em sprints `ACTIVE`/`COMPLETED` (`RN-05`).
- **Rotas & Testes:** [workspaceRoutes.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/routes/workspaceRoutes.ts), [memberModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/memberModel.test.ts) (2 testes) e [sprintModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/sprintModel.test.ts) (4 testes).

### Frontend MVC (`frontend/src/`)
- **Models:** [types.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/types.ts), [memberModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/memberModel.ts), [sprintModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/sprintModel.ts) e [sprintModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/sprintModel.test.ts) (2 testes).
- **Controllers:** [useTeamController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useTeamController.ts) e [useSprintCapacityController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useSprintCapacityController.ts).
- **Views:** [TeamCapacityView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/TeamCapacityView.tsx) (abas **Membros do Time** e **Capacidade por Sprint**, criação de Sprint com sugestão de dias úteis, prévia em tempo real e edição inline de dias/foco/override) conectado em [App.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/App.tsx).

---

## Épicos 3 e 4 Concluídos — `US-06` (Backlog & Tasks) e `US-07` a `US-09` (Sprint Planning Completa)

### Backend MVC (`backend/src/`)
- **Backlog & Tasks (`US-06`):**
  - [taskModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/taskModel.ts), [taskView.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/views/taskView.ts) e [taskController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/controllers/taskController.ts) — CRUD completo, filtros (texto, prioridade, status, responsável, "Sem estimativa"), cálculo automático de `estimatedHours` via Baseline (`RN-02`), reordenação transacional (`PUT /tasks/reorder`) e proteção contra alteração em sprints concluídas.
- **Sprint Planning & Iniciar Sprint (`US-07`, `US-08`, `US-09`):**
  - [sprintModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/sprintModel.ts), [sprintView.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/views/sprintView.ts) e [sprintController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/controllers/sprintController.ts) — Endpoint agregado `GET /sprints/:sprintId/planning` (sprint + baseline + membros + backlog + sprintTasks + `capacitySummary` + `startWarnings` `RN-04`) e `POST /sprints/:sprintId/start` garantindo unicidade de sprint `ACTIVE` (`RF-09`) e gravando snapshot imutável (`RN-05`).
- **Rotas & Testes:** [workspaceRoutes.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/routes/workspaceRoutes.ts), [taskModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/taskModel.test.ts) (3 testes) e [sprintModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/sprintModel.test.ts) (5 testes).

### Frontend MVC (`frontend/src/`)
- **Models:** [types.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/types.ts), [taskModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/taskModel.ts), [taskModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/taskModel.test.ts), [sprintModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/sprintModel.ts) e [sprintModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/sprintModel.test.ts).
- **Controllers:** [useBacklogController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useBacklogController.ts) e [usePlanningController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/usePlanningController.ts) (conectado à API com atualizações otimistas `< 100ms` e rollback automático em erro).
- **Views:** [BacklogView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/BacklogView.tsx), [PlanningView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/PlanningView.tsx) (drag-and-drop `@dnd-kit/core`, edição inline de pontos com presets + valor livre, barras de carga total e individuais por membro, e modal de confirmação **Iniciar Sprint** com alertas `RN-04`) e [App.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/App.tsx).

---

## Épico 5 Concluído — `US-10` (Daily), `US-11` (Review & Carry-over) e `US-12` (Retrospectiva) — **MVP 100% Completo**

### Backend MVC (`backend/src/`)
- **Cerimônias (`US-10`, `US-11`, `US-12`):**
  - [ceremonyModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/ceremonyModel.ts), [ceremonyView.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/views/ceremonyView.ts) e [ceremonyController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/controllers/ceremonyController.ts):
    - **Daily Scrum:** Board com dias restantes, progresso em pontos, tasks e CRUD/resolução de `Impediment`.
    - **Sprint Review:** Comparativo Capacidade Inicial vs. Snapshot Planejado vs. Velocity (`DONE` — `RN-06`) e encerramento atômico (`POST /sprints/:id/complete`) movendo pendências para o Backlog ou para a próxima Sprint em `PLANNING`.
    - **Retrospectiva:** 3 colunas (`WENT_WELL`, `TO_IMPROVE`, `ACTION_ITEM`) com responsável/conclusão e busca automática de `previousPendingActions` da sprint anterior.
- **Rotas & Testes:** [workspaceRoutes.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/routes/workspaceRoutes.ts) e [ceremonyModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/backend/src/models/ceremonyModel.test.ts) (4 testes).

### Frontend MVC (`frontend/src/`)
- **Models:** [types.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/types.ts), [ceremonyModel.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/ceremonyModel.ts) e [ceremonyModel.test.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/models/ceremonyModel.test.ts) (2 testes).
- **Controllers:** [useDailyController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useDailyController.ts) (troca otimista de status + timer regressivo de 15 min + impedimentos), [useReviewController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useReviewController.ts) e [useRetrospectiveController.ts](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/controllers/useRetrospectiveController.ts).
- **Views:** [DailyView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/DailyView.tsx), [ReviewView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/ReviewView.tsx), [RetrospectiveView.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/views/pages/RetrospectiveView.tsx) e [App.tsx](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/frontend/src/App.tsx) (todas as 7 rotas do MVP ativas, sem placeholders).

---

## Resultados Finais da Validação do MVP

| Verificação | Escopo | Resultado |
| :--- | :--- | :--- |
| `docker compose config --quiet` | Raiz | Passou (`exit code 0`) |
| `npx prisma validate` & `generate` | `backend/` | Passou — schema válido e Client v6.19.3 gerado |
| `npm test` (`vitest run`) | `backend/` | **29/29 testes passaram** (`7/7` suítes: `capacityCalculator`, `authModel`, `baselineModel`, `memberModel`, `sprintModel`, `taskModel`, `ceremonyModel`) |
| `npm run build` (`tsc`) | `backend/` | Passou sem erros |
| `npm test` (`vitest run`) | `frontend/` | **10/10 testes passaram** (`5/5` suítes: `capacityModel`, `baselineModel`, `sprintModel`, `taskModel`, `ceremonyModel`) |
| `npm run build` (`tsc -b && vite build`) | `frontend/` | Passou (`dist/` gerado em `4.18s`) |

---

## Documentação Versionada & Ambiente Local no Ar

- **Cópias dos planos do Gemini em `docs/planning/`:**
  - [00-mvp-architecture-plan.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docs/planning/00-mvp-architecture-plan.md)
  - [01-epic1-auth-baseline-plan.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docs/planning/01-epic1-auth-baseline-plan.md)
  - [02-epic2-team-capacity-plan.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docs/planning/02-epic2-team-capacity-plan.md)
  - [03-epics3-4-backlog-planning-plan.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docs/planning/03-epics3-4-backlog-planning-plan.md)
  - [04-epic5-daily-review-retro-plan.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docs/planning/04-epic5-daily-review-retro-plan.md)
  - [05-mvp-walkthrough.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docs/planning/05-mvp-walkthrough.md)
- **Roadmap futuro:** [ROADMAP_REFINEMENTS.md](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docs/ROADMAP_REFINEMENTS.md) (fases v1.1, v2.0, v2.1 e v2.2 AWS Aurora).
- **Ambiente Local Validado ao Vivo:**
  - **PostgreSQL 16 (Docker Compose):** `agile-scrum-postgres` (`Up / healthy` na porta **`5433`**, ajustada em [docker-compose.yml](file:///C:/Users/guilh/OneDrive/Documentos/Projects/agile-scrum-app/docker-compose.yml) e `.env` para não conflitar com o PostgreSQL local já existente na porta `5432`).
  - **Prisma Migration:** `20261202185417_init` aplicada com sucesso (`Database schema is up to date!`).
  - **Backend API:** rodando em `http://localhost:3333` — `GET /api/v1/health` retornando `status: "ok"`, `database: "connected"`.
  - **Frontend Vite:** rodando em `http://localhost:5173` — `HTTP 200`.
