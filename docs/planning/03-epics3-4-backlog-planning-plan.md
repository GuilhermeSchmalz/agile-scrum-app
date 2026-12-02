# Plano de Implementação — Épicos 3 e 4 (`US-06` a `US-09`: Backlog, Tasks & Sprint Planning)

## Goal Description
Implementar ponta a ponta (Backend MVC + Frontend MVC) o núcleo operacional do MVP — **Backlog & Tasks (`US-06`)** e **Sprint Planning completa conectada à API (`US-07`, `US-08`, `US-09`)**:
1. **`US-06` — Gestão de Backlog e Tasks:** CRUD completo, reordenação de prioridade, edição inline de Story Points (presets da tabela `EffortBaseline` + valor customizado) com cálculo automático de horas equivalentes (`RN-02`), badge "Sem estimativa" e filtros (texto, prioridade, responsável e "Sem estimativa").
2. **`US-07` — Sprint Planning Split-View Real:** Substituir o preview local da `PlanningView` pela integração completa com a API, permitindo mover tasks entre **Backlog ↔ Sprint** via **drag-and-drop (`@dnd-kit`)** e botões rápidos (`+` / `−`), com atualizações otimistas (`< 100ms`, `RNF-02`) e rollback em caso de erro (`RNF-07`).
3. **`US-08` — Capacidade Total + Barras de Carga Individual por Membro:** Alimentadas pelas capacidades reais da sprint (`SprintMemberCapacity`) e baseline do workspace (`EffortBaseline`), recalculando instantaneamente ao mover tasks, alterar pontos ou trocar responsável, além de sinalizar tasks sem responsável ou sem estimativa.
4. **`US-09` — Fechamento da Planning e Início da Sprint (Snapshot):** Edição do `Sprint Goal`, modal de confirmação exibindo alertas (sobrecarga total `> 100%`, membros sobrecarregados, tasks sem estimativa/responsável — sem bloquear, conforme `RN-04`), garantia de unicidade de Sprint `ACTIVE` (`RF-09`) e gravação atômica do snapshot imutável (`RN-05`).

---

## User Review Required

> [!IMPORTANT]
> **Regras de negócio a confirmar antes da execução:**
> 1. **Edição de escopo após iniciar a Sprint (`RN-05`):** Uma vez `ACTIVE`, o `plannedPointsSnapshot` e `initialCapacity*Snapshot` nunca são alterados. Tasks ainda poderão ser consultadas e atualizadas na Daily (Épico 5), mas o botão "Iniciar Sprint" e a tela de planejamento em si ficarão bloqueados para sprints `COMPLETED` (e com badge "Sprint Ativa" para sprints já iniciadas).
> 2. **Valor customizado de Story Points (`RF-12`):** Além dos presets da tabela de baseline configurada pelo time (ex.: `1, 2, 3, 5, 8, 13`), tanto o Backlog quanto a Planning permitirão digitar qualquer valor numérico positivo customizado, aplicando fallback linear (`pontos × hoursPerStoryPoint`).
> 3. **Reordenação no Backlog (`RF-11`):** Disponibilizaremos reordenação por botões rápidos (subir/descer) no Backlog e drag-and-drop entre Backlog e Sprint na Planning via `@dnd-kit`, persistindo `orderIndex` via `PUT /tasks/reorder`.

---

## Contratos REST dos Épicos 3 e 4 (`/api/v1/workspaces/:workspaceId/...`)

Todas as rotas exigem cookie JWT (`requireAuth`) e validação de pertencimento ao workspace (`assertWorkspaceMember`).

| Método | Rota | Responsabilidade |
| :--- | :--- | :--- |
| `GET` | `/tasks?scope=backlog\|all&sprintId=&search=&priority=&assigneeId=&unestimated=true` | Lista tasks do workspace (ordenadas por `orderIndex asc, createdAt asc`). |
| `POST` | `/tasks` | Cria task (no Backlog ou em uma Sprint `PLANNING`) calculando `estimatedHours` pela baseline e `orderIndex` automático. |
| `PATCH` | `/tasks/:taskId` | Edita título, descrição, prioridade, `effortPoints` (recalculando `estimatedHours`), `assigneeId`, `status` ou `sprintId` (mover Backlog ↔ Sprint). |
| `PUT` | `/tasks/reorder` | Atualiza `orderIndex` em transação para uma lista ordenada de `taskIds`. |
| `DELETE` | `/tasks/:taskId` | Exclui task (rejeita se estiver em sprint `COMPLETED`). |
| `GET` | `/sprints/:sprintId/planning` | Retorna dados agregados da Planning: `sprint`, `baseline`, `members`, `backlogTasks`, `sprintTasks` e `capacitySummary` (total + barras individuais). |
| `POST` | `/sprints/:sprintId/start` | Valida unicidade de sprint `ACTIVE` (`409 ACTIVE_SPRINT_ALREADY_EXISTS`), salva `goal` opcional e grava snapshot imutável (`plannedPointsSnapshot`, `initialCapacityPointsSnapshot`, `initialCapacityHoursSnapshot`, `startedAt`). |

---

## Fluxo MVC — Sprint Planning com Atualização Otimista

```mermaid
sequenceDiagram
    actor SM as Scrum Master
    participant PV as PlanningView (@dnd-kit + CapacityBarView)
    participant PC as usePlanningController (TanStack Query)
    participant API as Backend WorkspaceRoutes
    participant TC as TaskController / SprintController
    participant M as TaskModel / SprintModel + capacityCalculator

    SM->>PV: Arrasta task do Backlog para Sprint (ou troca pontos/membro)
    PV->>PC: moveTaskToSprint / updateTask
    PC-->>PV: Atualização otimista (< 100ms) -> recalcula barra total e barras individuais
    PC->>API: PATCH /workspaces/:ws/tasks/:taskId
    API->>TC: TaskController.update
    TC->>M: Atualiza Task + recalcula estimatedHours pela Baseline
    M-->>TC: Task persistida
    TC-->>PC: 200 OK (invalida queries) / Erro -> rollback otimista

    SM->>PV: Clica em "Iniciar Sprint"
    PV->>PC: Abre modal com alertas (RN-04: sobrecarga / sem pontos / sem dono)
    SM->>PV: Confirma início
    PC->>API: POST /workspaces/:ws/sprints/:id/start { goal }
    API->>TC: SprintController.start
    TC->>M: Verifica unicidade ACTIVE + grava snapshot imutável (RN-05)
    M-->>PC: Sprint ACTIVE com snapshot gravado
```

---

## Proposed Changes

### 1. Backend MVC (`backend/src/`)

#### [NEW] `backend/src/models/taskModel.ts`
- Schemas Zod:
  - `taskPrioritySchema` (`LOW | MEDIUM | HIGH`), `taskStatusSchema` (`TODO | IN_PROGRESS | DONE`).
  - `createTaskSchema`: `title` (2..200), `description` (nullable/optional), `effortPoints` (`> 0` ou `null`, optional), `priority` (default `MEDIUM`), `assigneeId` (uuid nullable/optional), `sprintId` (uuid nullable/optional).
  - `updateTaskSchema`: todos os campos opcionais + `status` + `orderIndex`.
  - `reorderTasksSchema`: `taskIds` (array de UUIDs não vazio).
  - `listTasksQuerySchema`: `scope` (`backlog | all`), `sprintId`, `search`, `priority`, `assigneeId`, `unestimated`.
- Operações Prisma:
  - `listTasks(userId, workspaceId, filters)` — Filtra por workspace + critérios e ordena por `orderIndex asc, createdAt asc`.
  - `createTask(userId, workspaceId, input)` — Valida `assigneeId`/`sprintId` pertencentes ao workspace (bloqueando sprint `COMPLETED`), calcula `estimatedHours` via `pointsToHours`, obtém próximo `orderIndex` e cria.
  - `updateTask(userId, workspaceId, taskId, input)` — Valida pertencimento, bloqueia alterações em sprint `COMPLETED`, recalcula `estimatedHours` sempre que `effortPoints` mudar e atualiza.
  - `reorderTasks(userId, workspaceId, taskIds)` — Atualiza `orderIndex` sequencial (`0..n-1`) em `prisma.$transaction`.
  - `deleteTask(userId, workspaceId, taskId)` — Exclui task (rejeita se estiver em sprint `COMPLETED`).

#### [NEW] `backend/src/views/taskView.ts`
- Converte `effortPoints` e `estimatedHours` (`Decimal` → `number | null`), inclui `isUnestimated: effortPoints === null || effortPoints <= 0` e resumo do `assignee` (`{ id, name, roleTitle } | null`).

#### [NEW] `backend/src/controllers/taskController.ts`
- `list`, `create`, `update`, `reorder`, `remove`.

---

#### [MODIFY] `backend/src/models/sprintModel.ts`
- Adicionar `startSprintSchema`: `{ goal?: string | null }`.
- Adicionar helper puro `buildStartSprintWarnings(summary: SprintCapacitySummary)` retornando lista estruturada de alertas (`RN-04`: `SPRINT_OVERLOADED`, `MEMBER_OVERLOADED` com nomes dos membros, `UNESTIMATED_TASKS`, `UNASSIGNED_TASKS`).
- Adicionar `getSprintPlanningBoard(userId, workspaceId, sprintId)` — Carrega em paralelo: `workspace` (com `effortBaselines`), `sprint` (com `memberCapacities` + `teamMember`), `backlogTasks` (`sprintId: null`) e `sprintTasks` (`sprintId`).
- Adicionar `startSprint(userId, workspaceId, sprintId, input)` — Transação atômica:
  1. Confirma `sprint.status === 'PLANNING'` (`409 SPRINT_NOT_IN_PLANNING`);
  2. Verifica se já existe outra sprint `ACTIVE` no workspace (`409 ACTIVE_SPRINT_ALREADY_EXISTS` — `RF-09`);
  3. Calcula `SprintCapacitySummary` atual via `calculateSprintCapacitySummary`;
  4. Atualiza sprint para `status = 'ACTIVE'`, `startedAt = new Date()`, `goal` (se enviado), `plannedPointsSnapshot = summary.committedPoints`, `initialCapacityPointsSnapshot = summary.totalCapacityPoints`, `initialCapacityHoursSnapshot = summary.totalCapacityHours`.

#### [MODIFY] `backend/src/views/sprintView.ts`
- Adicionar `SprintView.planningBoard(...)` retornando: `sprint`, `baseline` (`hoursPerStoryPoint`, `effortBaselines`), `members`, `backlogTasks`, `sprintTasks`, `capacitySummary` e `startWarnings`.

#### [MODIFY] `backend/src/controllers/sprintController.ts`
- Adicionar `getPlanning` e `start`.

#### [MODIFY] `backend/src/routes/workspaceRoutes.ts`
- Registrar:
  - `GET /tasks`, `POST /tasks`, `PUT /tasks/reorder`, `PATCH /tasks/:taskId`, `DELETE /tasks/:taskId`
  - `GET /sprints/:sprintId/planning`, `POST /sprints/:sprintId/start`

#### [NEW] `backend/src/models/taskModel.test.ts` e [MODIFY] `backend/src/models/sprintModel.test.ts`
- Testes unitários de validação de tasks/reorder, `TaskView` (`isUnestimated` + Decimal), `buildStartSprintWarnings` (`RN-04`) e `SprintView.planningBoard`.

---

### 2. Frontend MVC (`frontend/src/`)

#### [MODIFY] `frontend/src/models/types.ts`
- Expandir `ScrumTask` (incluir `isUnestimated`, `assignee` opcional, `createdAt`), e adicionar `CreateTaskPayload`, `UpdateTaskPayload`, `TaskFilters`, `StartSprintWarning`, `PlanningBoardDetail`.

#### [NEW] `frontend/src/models/taskModel.ts`
- Chamadas HTTP (`fetchWorkspaceTasks`, `createWorkspaceTask`, `updateWorkspaceTask`, `reorderWorkspaceTasks`, `deleteWorkspaceTask`).
- Helper puro `filterBacklogTasks` para filtragem instantânea de busca/prioridade/"Sem estimativa".

#### [MODIFY] `frontend/src/models/sprintModel.ts` e `frontend/src/models/sprintModel.test.ts`
- Adicionar `fetchSprintPlanningBoard`, `updateWorkspaceSprint`, `startWorkspaceSprint`.
- Adicionar helper puro `buildClientStartWarnings(summary)` com testes unitários em Vitest.

#### [NEW] `frontend/src/controllers/useBacklogController.ts`
- Gerencia listagem de tasks do backlog, criação rápida, edição inline de pontos/prioridade/responsável, reordenação cima/baixo, exclusão e filtros.

#### [MODIFY] `frontend/src/controllers/usePlanningController.ts`
- Substituir completamente o estado local mockado pela integração real via TanStack Query:
  - Busca lista de sprints do workspace (selecionando automaticamente a sprint `PLANNING`, ou a `ACTIVE` se não houver planejamento) e carrega `fetchSprintPlanningBoard`;
  - Implementa mutações **otimistas** (`moveTaskToSprint`, `moveTaskToBacklog`, `assignTaskMember`, `updateTaskPoints`) que atualizam imediatamente o cache de `PlanningBoardDetail` e recalculam `capacitySummary` via `computeSprintCapacity` (`< 100ms`), com rollback automático se a API falhar;
  - Permite salvar `Sprint Goal` inline (`updateWorkspaceSprint`);
  - Expõe `startSprint` + `startWarnings` para o modal de confirmação de início da sprint.

#### [NEW] `frontend/src/views/pages/BacklogView.tsx`
- Tela completa de **Backlog & Tasks (`US-06`)**:
  - Formulário rápido de criação (título, descrição opcional, prioridade, esforço via presets da baseline ou livre, responsável opcional);
  - Barra de filtros (busca por texto, prioridade, toggle "Apenas sem estimativa");
  - Lista priorizada com edição inline de pontos (mostrando horas equivalentes pela baseline) e responsável, badge "Sem estimativa", botões subir/descer prioridade e botão excluir com confirmação.

#### [MODIFY] `frontend/src/views/pages/PlanningView.tsx`
- Tela completa de **Sprint Planning (`US-07`, `US-08`, `US-09`)**:
  - Cabeçalho com seletor de Sprint, status (`Planejamento` / `Ativa`), input editável do `Sprint Goal` + botão salvar, e botão **Iniciar Sprint**;
  - Barra consolidada de capacidade da Sprint (`CapacityBarView`);
  - Grid de **Barras de Carga Individual por Membro** (`CapacityBarView` compacto) + banner discreto se houver tasks sem responsável ou sem estimativa;
  - Área split-view com **`@dnd-kit/core`** (`DndContext`, `useDroppable`, `useDraggable`): arraste tasks entre **Backlog** e **Sprint Comprometida** ou use os botões rápidos `→ Sprint` / `← Backlog`, com edição inline de pontos (presets + custom) e responsável;
  - Modal de confirmação ao clicar em **Iniciar Sprint** listando todos os alertas (`RN-04`) e exibindo o resumo do snapshot que será congelado (`RN-05`).

#### [MODIFY] `frontend/src/App.tsx`
- Conectar a rota `/backlog` à `BacklogView`.

---

## Verification Plan

### Automated Tests
1. **Backend (`backend/`):**
   - `npm test` — Executar todos os 21 testes existentes + novos testes de `taskModel.test.ts` e expansão de `sprintModel.test.ts`.
   - `npm run build` — `tsc` sem erros.
2. **Frontend (`frontend/`):**
   - `npm test` — Executar todos os 6 testes existentes + novos testes de `buildClientStartWarnings` e `filterBacklogTasks`.
   - `npm run build` — `tsc -b && vite build` sem erros.

### Manual Verification (Com Docker Desktop + PostgreSQL ativos)
1. Em `/backlog`: criar 4+ tasks (incluindo 1 sem estimativa), testar edição inline de pontos (conferindo horas pela baseline), reordenar prioridade e filtrar por "Sem estimativa".
2. Em `/planning`:
   - Arrastar (drag-and-drop) e mover por botão tasks do Backlog para a Sprint e confirmar recálculo instantâneo da barra consolidada e das **barras individuais por membro**.
   - Sobrecarregar 1 membro acima de 100% e confirmar mudança visual para vermelho + ícone de alerta (sem bloquear).
   - Editar o `Sprint Goal`, clicar em **Iniciar Sprint**, conferir os alertas listados no modal e confirmar → validar que a sprint muda para `ACTIVE` com snapshot gravado e tentar iniciar uma segunda sprint para confirmar bloqueio `RF-09`.
