# Plano de Implementação — Épico 5 (`US-10`, `US-11` e `US-12`: Daily, Review & Retrospectiva)

## Goal Description
Concluir o **MVP completo do `agile-scrum-app`** implementando ponta a ponta (Backend MVC + Frontend MVC) as três cerimônias restantes do ciclo Scrum e removendo todos os placeholders de rotas do frontend:
1. **`US-10` — Daily Scrum:** Quadro rápido da Sprint ativa agrupável **Por Status** (`A fazer`, `Em andamento`, `Concluído`) ou **Por Membro**, troca de status em 1 clique com atualização otimista, gestão de **Impedimentos** (com vínculo opcional a task/membro e resolução) e **cronômetro regressivo de 15 min** (iniciar, pausar, resetar).
2. **`US-11` — Sprint Review & Carry-over Atômico:** Painel comparando **Capacidade Inicial**, **Pontos Planejados (snapshot)** e **Pontos Entregues (Velocity `DONE`)**, taxa de conclusão (%), listas de entregues vs. pendentes e botão **Encerrar Sprint** com escolha atômica do destino das pendências (*Backlog* ou *próxima Sprint em Planejamento*).
3. **`US-12` — Retrospectiva:** Quadro por sprint com 3 colunas (*O que foi bem*, *O que pode melhorar*, *Itens de ação* com checkbox e responsável opcional) e painel em destaque exibindo **Itens de ação não concluídos da sprint anterior** (com opção de marcá-los como concluídos diretamente).

---

## User Review Required

> [!IMPORTANT]
> **Regras de comportamento do Épico 5 para validar antes da execução:**
> 1. **Comportamento do Carry-over ao Encerrar Sprint (`US-11`):**
>    - Tasks com status `DONE` permanecem vinculadas à sprint encerrada (para histórico e Velocity `RN-06`).
>    - Tasks não concluídas (`TODO` ou `IN_PROGRESS`) são movidas atomicamente na mesma transação para o **Backlog** (`sprintId = null`) ou para uma **Sprint em `PLANNING`** selecionada pelo facilitador.
> 2. **Ações Pendentes da Sprint Anterior na Retrospectiva (`US-12`):**
>    - Ao abrir a Retrospectiva de uma sprint, o backend busca automaticamente os cartões `ACTION_ITEM` com `isCompleted = false` da sprint imediatamente anterior (ordenada por `createdAt`), permitindo revisá-los e marcá-los como concluídos ali mesmo.
> 3. **Modo Consulta em Sprints Concluídas:**
>    - A Daily e a Review permitem selecionar qualquer sprint (priorizando a `ACTIVE`), exibindo métricas e listas em modo somente leitura quando `status === 'COMPLETED'`. Na Retrospectiva, o time continua podendo adicionar/concluir notas e itens de ação mesmo após encerrar a sprint (já que a Retrospectiva ocorre logo após a Review).

---

## Contratos REST do Épico 5 (`/api/v1/workspaces/:workspaceId/...`)

Todas as rotas exigem cookie JWT (`requireAuth`) e validação de pertencimento ao workspace (`assertWorkspaceMember`).

| Método | Rota | Responsabilidade |
| :--- | :--- | :--- |
| `GET` | `/sprints/:sprintId/daily` | Retorna sprint, dias restantes, progresso em pontos, membros, tasks e impedimentos (abertos primeiro). |
| `POST` | `/sprints/:sprintId/impediments` | Cria impedimento (`description`, `taskId?`, `teamMemberId?`). |
| `PATCH` | `/sprints/:sprintId/impediments/:impedimentId` | Atualiza descrição ou alterna `status` (`OPEN` ↔ `RESOLVED`, gravando `resolvedAt`). |
| `DELETE` | `/sprints/:sprintId/impediments/:impedimentId` | Remove impedimento. |
| `GET` | `/sprints/:sprintId/review` | Retorna métricas (Capacidade Inicial, Snapshot Planejado, Velocity Entregue, taxas %), listas entregues vs. pendentes e sprints `PLANNING` disponíveis para carry-over. |
| `POST` | `/sprints/:sprintId/complete` | Encerra a sprint `ACTIVE` em transação atômica: grava `deliveredPoints` (`RN-06`), `completedAt` e aplica carry-over das tasks não concluídas. |
| `GET` | `/sprints/:sprintId/retrospective` | Retorna sprint, membros, cartões da retrospectiva (3 colunas) e `previousPendingActions` da sprint anterior. |
| `POST` | `/sprints/:sprintId/retrospective/cards` | Cria cartão (`category`, `content`, `assigneeId?`). |
| `PATCH` | `/sprints/:sprintId/retrospective/cards/:cardId` | Atualiza `content`, `assigneeId` ou `isCompleted` (aceita inclusive concluir ação vinda da sprint anterior). |
| `DELETE` | `/sprints/:sprintId/retrospective/cards/:cardId` | Remove cartão da retrospectiva. |

---

## Fluxo MVC — Fechamento do Ciclo Scrum

```mermaid
flowchart LR
    D["DailyView (Status/Membro + Impedimentos + Timer 15m)"] -->|"PATCH /tasks/:id & /impediments"| API["CeremonyController / TaskController"]
    R["ReviewView (Snapshot vs Velocity + Modal Carry-over)"] -->|"POST /sprints/:id/complete"| API
    RT["RetrospectiveView (3 Colunas + Acoes Anteriores)"] -->|"CRUD /retrospective/cards"| API
    API --> CM["CeremonyModel (Transacoes Prisma + Velocity RN-06)"]
    CM --> CV["CeremonyView (DTOs & Metricas)"]
```

---

## Proposed Changes

### 1. Backend MVC (`backend/src/`)

#### [NEW] `backend/src/models/ceremonyModel.ts`
- Helpers puros:
  - `computeDaysRemaining(endDate: Date, referenceDate?: Date): number` — Retorna dias corridos restantes até `endDate` (mínimo `0`).
  - `computeReviewMetrics(input)` — Calcula `deliveredPoints` (via `calculateDeliveredVelocity`), `currentScopePoints`, `deliveryRateVsPlannedPercent` e `deliveryRateVsScopePercent`.
- Schemas Zod:
  - `createImpedimentSchema`: `description` (3..1000), `taskId` (uuid nullable/optional), `teamMemberId` (uuid nullable/optional).
  - `updateImpedimentSchema`: `description` (optional), `status` (`OPEN | RESOLVED`, optional).
  - `completeSprintSchema`: `carryOverDestination` (`BACKLOG | NEXT_SPRINT`), `targetSprintId` (uuid optional, obrigatório quando `NEXT_SPRINT`).
  - `createRetroCardSchema`: `category` (`WENT_WELL | TO_IMPROVE | ACTION_ITEM`), `content` (2..1000), `assigneeId` (uuid nullable/optional).
  - `updateRetroCardSchema`: `content` (optional), `assigneeId` (uuid nullable/optional), `isCompleted` (`boolean`, optional).
- Operações Prisma:
  - `getDailyBoard`, `createImpediment`, `updateImpediment`, `deleteImpediment`.
  - `getReviewSummary`, `completeSprintWithCarryOver` (transação atômica validando `status === 'ACTIVE'`, gravando `deliveredPoints`, `completedAt` e movendo tasks `status !== 'DONE'` para Backlog ou próxima sprint `PLANNING`).
  - `getRetrospectiveBoard` (inclui busca da sprint anterior para `previousPendingActions`), `createRetroCard`, `updateRetroCard` (permite marcar ação de outra sprint do mesmo workspace como concluída), `deleteRetroCard`.

#### [NEW] `backend/src/views/ceremonyView.ts`
- Serializers: `CeremonyView.impediment`, `CeremonyView.daily`, `CeremonyView.review`, `CeremonyView.retroCard`, `CeremonyView.retrospective`.

#### [NEW] `backend/src/controllers/ceremonyController.ts`
- Handlers: `getDaily`, `createImpediment`, `updateImpediment`, `deleteImpediment`, `getReview`, `completeSprint`, `getRetrospective`, `createRetroCard`, `updateRetroCard`, `deleteRetroCard`.

#### [MODIFY] `backend/src/routes/workspaceRoutes.ts`
- Registrar todas as rotas do Épico 5 sob `workspaceRouter`.

#### [NEW] `backend/src/models/ceremonyModel.test.ts`
- Testes unitários de `computeDaysRemaining`, `computeReviewMetrics` (`RN-06`), `completeSprintSchema` (exigindo `targetSprintId` quando `NEXT_SPRINT`), `createImpedimentSchema`, `createRetroCardSchema` e `CeremonyView`.

---

### 2. Frontend MVC (`frontend/src/`)

#### [MODIFY] `frontend/src/models/types.ts`
- Adicionar `ImpedimentItem`, `DailyBoardDetail`, `ReviewMetrics`, `ReviewSummaryDetail`, `CompleteSprintPayload`, `RetroCategory`, `RetroCardItem`, `RetrospectiveDetail`.

#### [NEW] `frontend/src/models/ceremonyModel.ts` e `frontend/src/models/ceremonyModel.test.ts`
- Chamadas HTTP para Daily, Impedimentos, Review, Complete Sprint e Retrospectiva.
- Helpers puros `formatCountdownSeconds(seconds)` (`MM:SS`) e `groupTasksByAssignee(tasks, members)` com testes unitários em Vitest.

#### [NEW] `frontend/src/controllers/useDailyController.ts`
- Seletor de Sprint (priorizando `ACTIVE`), alternância de modo **Por Status** / **Por Membro**, mutação otimista de troca de status da task (`TODO` / `IN_PROGRESS` / `DONE`), CRUD/resolução de impedimentos e cronômetro regressivo de 15 minutos (`900s`) com `start`, `pause`, `reset`.

#### [NEW] `frontend/src/controllers/useReviewController.ts`
- Seletor de Sprint (priorizando `ACTIVE`, depois `COMPLETED`), carregamento da Review e controle do modal de **Encerrar Sprint** com escolha de carry-over (`BACKLOG` vs. `NEXT_SPRINT`).

#### [NEW] `frontend/src/controllers/useRetrospectiveController.ts`
- Seletor de Sprint, criação rápida de cartões por coluna, checkbox de conclusão em `ACTION_ITEM` (inclusive para ações pendentes da sprint anterior) e exclusão de cartões.

#### [NEW] `frontend/src/views/pages/DailyView.tsx`
- Cabeçalho com seletor de Sprint, Sprint Goal, dias restantes, barra de progresso em pontos (`Entregues / Total`) e **Timer de 15 min** interativo.
- Alternador **Por Status** (3 colunas) ↔ **Por Membro** (agrupamento por participante + sem responsável), com botões rápidos de troca de status em 1 clique.
- Painel lateral/inferior de **Impedimentos** (adicionar com vínculo opcional a task/membro, marcar como resolvido/reabrir, excluir).

#### [NEW] `frontend/src/views/pages/ReviewView.tsx`
- Cards de métricas comparando **Capacidade Inicial**, **Pontos Planejados (Snapshot)**, **Pontos Entregues (Velocity)** e **Taxa de Entrega (%)**.
- Duas listas claras: **Itens Entregues (`DONE`)** e **Itens Não Concluídos**.
- Botão **Encerrar Sprint** (quando `ACTIVE`) abrindo modal com escolha de carry-over (*Mover pendentes para o Backlog* ou *Mover para próxima Sprint em Planejamento*).

#### [NEW] `frontend/src/views/pages/RetrospectiveView.tsx`
- Painel destacado no topo (quando houver) com **Itens de ação pendentes da sprint anterior** e checkbox para concluir.
- Quadro de 3 colunas: **O que foi bem**, **O que pode melhorar** e **Itens de ação** (com responsável opcional e checkbox de conclusão).

#### [MODIFY] `frontend/src/App.tsx`
- Conectar `/daily` → `DailyView`, `/review` → `ReviewView`, `/retrospective` → `RetrospectiveView` (removendo o uso de `ModulePlaceholderView`).

---

## Verification Plan

### Automated Tests
1. **Backend (`backend/`):**
   - `npm test` — Executar todos os 25 testes existentes + novos testes de `ceremonyModel.test.ts`.
   - `npm run build` — Compilação TypeScript (`tsc`) sem erros.
2. **Frontend (`frontend/`):**
   - `npm test` — Executar todos os 8 testes existentes + novo `ceremonyModel.test.ts`.
   - `npm run build` — `tsc -b && vite build` sem erros.

### Manual Verification (Com Docker Desktop + PostgreSQL ativos)
1. **Daily (`/daily`):** Alternar entre *Por Status* e *Por Membro*, mover 2 tasks para `Concluído` verificando progresso em pontos, testar o timer de 15 min e cadastrar + resolver 1 impedimento.
2. **Review (`/review`):** Conferir comparativo Capacidade Inicial vs. Planejado (snapshot) vs. Entregue (`DONE`), clicar em **Encerrar Sprint**, escolher carry-over (Backlog ou próxima Sprint `PLANNING`) e validar que a sprint vira `COMPLETED` com Velocity gravada e as pendentes foram movidas corretamente.
3. **Retrospectiva (`/retrospective`):** Adicionar cartões nas 3 colunas, atribuir responsável e deixar 1 item de ação pendente; criar/abrir a próxima sprint e confirmar que o item de ação pendente aparece em destaque para acompanhamento contínuo.
