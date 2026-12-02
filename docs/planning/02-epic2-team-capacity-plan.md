# Plano de Implementação — Épico 2 (`US-03`, `US-04` e Base de Sprints `US-05`)

## Goal Description
Implementar ponta a ponta (Backend MVC + Frontend MVC) o **Épico 2** do `agile-scrum-app`:
1. **`US-03` — Cadastro de Membros com Fator de Foco Individual:** CRUD e inativação/reativação de membros do time com papel, jornada diária padrão, coeficiente de foco individual opcional (herdando do workspace quando nulo) e prévia da capacidade padrão em horas focadas e pontos/sprint.
2. **`US-04` — Ajuste de Disponibilidade e Capacidade na Sprint:** Pré-alocação automática de membros ativos ao criar uma sprint, ajuste por sprint de dias disponíveis (férias/folgas/feriados), fator de foco específico da sprint, override manual de pontos e inclusão/remoção de participantes, recalculando em tempo real Horas Brutas, Horas Focadas e Capacidade Total.
3. **Base de Sprints (`US-05`):** Criação, edição e listagem/histórico de Sprints com cálculo automático de dias úteis (segunda a sexta, editável para feriados) para dar suporte direto à gestão de capacidade por sprint e preparar o terreno para o Épico 3 (Backlog & Planning).

---

## User Review Required

> [!IMPORTANT]
> **Regras e comportamentos deste épico para validar antes da execução:**
> 1. **Pré-alocação ao criar Sprint:** Ao criar uma nova Sprint (`PLANNING`), todos os membros com `isActive = true` serão automaticamente incluídos em `SprintMemberCapacity` com `availableDays = sprint.workingDays`, `hoursPerDay = member.defaultHoursPerDay` e `focusFactor = member.defaultFocusFactor ?? workspace.defaultFocusFactor`.
> 2. **Proteção de histórico (`RN-03` e `RN-05`):**
>    - Inativar um membro não o remove de sprints já criadas nem altera histórico; apenas impede que entre automaticamente em **novas** sprints.
>    - Ajustes de capacidade por sprint só são permitidos em sprints `PLANNING` (sprints `ACTIVE` e `COMPLETED` ficam em modo somente leitura na aba de capacidade para preservar o snapshot da Planning).
> 3. **Cálculo de dias úteis:** Ao selecionar `startDate` e `endDate` na criação de sprint, o sistema sugere automaticamente os dias úteis (segunda a sexta), mantendo o campo editável caso haja feriados na semana.

---

## Contratos REST do Épico 2 (`/api/v1/workspaces/:workspaceId/...`)

Todas as rotas exigem cookie JWT (`requireAuth`) e validação de pertencimento ao workspace (`assertWorkspaceMember`).

| Método | Rota | Responsabilidade |
| :--- | :--- | :--- |
| `GET` | `/members?includeInactive=true` | Lista membros do workspace com prévia de capacidade padrão (horas brutas/focadas e pontos). |
| `POST` | `/members` | Cria membro (`name`, `roleTitle`, `defaultHoursPerDay`, `defaultFocusFactor?`). |
| `PATCH` | `/members/:memberId` | Atualiza dados do membro e/ou altera `isActive` (`true`/`false`). |
| `GET` | `/sprints` | Lista sprints do workspace (mais recentes primeiro) com resumo de capacidade e status. |
| `POST` | `/sprints` | Cria sprint (`PLANNING`) e pré-aloca automaticamente todos os membros ativos em transação. |
| `PATCH` | `/sprints/:sprintId` | Edita `name`, `goal`, `startDate`, `endDate` e `workingDays` (sprints não concluídas). |
| `GET` | `/sprints/:sprintId/capacity` | Retorna detalhes da sprint, capacidades de cada participante, membros ativos disponíveis para adicionar e totais consolidados. |
| `PUT` | `/sprints/:sprintId/capacity/:memberId` | Upsert da capacidade de um membro na sprint (`availableDays`, `hoursPerDay`, `focusFactor`, `manualPointsOverride`), recalculando `calculatedHours` e `calculatedPoints`. |
| `DELETE` | `/sprints/:sprintId/capacity/:memberId` | Remove um membro daquela sprint específica (apenas se `status === 'PLANNING'`). |

---

## Fluxo MVC — Gestão de Time e Capacidade por Sprint

```mermaid
flowchart LR
    V1["TeamCapacityView (Aba Membros / Aba Capacidade da Sprint)"] <--> C1["useTeamController & useSprintCapacityController"]
    C1 <--> M1["memberModel.ts & sprintModel.ts (API Client + Preview Helpers)"]
    M1 <--> R1["workspaceRoutes.ts (requireAuth)"]
    R1 --> BC["MemberController & SprintController"]
    BC --> BM["MemberModel & SprintModel (Prisma + capacityCalculator)"]
    BC --> BV["MemberView & SprintView (DTOs & Consolidado)"]
```

---

## Proposed Changes

### 1. Backend MVC (`backend/src/`)

#### [NEW] `backend/src/models/memberModel.ts`
- Schemas Zod:
  - `createMemberSchema`: `name` (2..120), `roleTitle` (2..80), `defaultHoursPerDay` (`1..16`, default `8`), `defaultFocusFactor` (`0.10..1.00` ou `null`, opcional).
  - `updateMemberSchema`: todos os campos opcionais + `isActive` (`boolean`).
- Operações Prisma:
  - `listWorkspaceMembers(userId, workspaceId, includeInactive)` — Valida membership, busca workspace (para herança de foco/baseline) e lista `TeamMember` ordenados por `isActive desc, name asc`.
  - `createMember(userId, workspaceId, input)` — Cria `TeamMember` no workspace.
  - `updateMember(userId, workspaceId, memberId, input)` — Garante que o membro pertence ao `workspaceId` (`404 MEMBER_NOT_FOUND`) e atualiza.

#### [NEW] `backend/src/views/memberView.ts`
- Serializa `TeamMember` convertendo `Decimal` → `number`, indicando:
  - `effectiveFocusFactor`: `defaultFocusFactor ?? workspace.defaultFocusFactor`;
  - `inheritsWorkspaceFocus`: `defaultFocusFactor === null`;
  - `defaultCapacity`: `{ rawHours, focusedHours, points }` calculado via `calculateMemberCapacity`.

#### [NEW] `backend/src/controllers/memberController.ts`
- `list`, `create`, `update`.

---

#### [NEW] `backend/src/models/sprintModel.ts`
- Helper puro `countBusinessDays(startDate: Date, endDate: Date): number` — Conta dias úteis (segunda a sexta, inclusivo) em UTC para evitar desvios de fuso horário.
- Schemas Zod:
  - `createSprintSchema`: `name` (2..120), `goal` (opcional/nullable), `startDate` (`YYYY-MM-DD`), `endDate` (`YYYY-MM-DD`, validado `endDate > startDate`), `workingDays` (`int 1..60`, opcional — calculado via `countBusinessDays` se omitido).
  - `updateSprintSchema`: mesmos campos opcionais, validando `endDate > startDate`.
  - `upsertSprintMemberCapacitySchema`: `availableDays` (`0..60`), `hoursPerDay` (`1..16`), `focusFactor` (`0.10..1.00`), `manualPointsOverride` (`>= 0` ou `null`).
- Operações Prisma:
  - `listWorkspaceSprints(userId, workspaceId)` — Retorna sprints com suas `memberCapacities` para resumo.
  - `createSprintWithActiveMembers(userId, workspaceId, input)` — Transação atômica: cria Sprint + pré-aloca todos os `TeamMember` ativos calculando `calculatedHours` e `calculatedPoints`.
  - `updateSprint(userId, workspaceId, sprintId, input)` — Atualiza sprint (rejeita se `COMPLETED`).
  - `getSprintCapacityDetail(userId, workspaceId, sprintId)` — Carrega sprint, capacidades alocadas e membros ativos ainda não alocados na sprint.
  - `upsertSprintMemberCapacity(userId, workspaceId, sprintId, memberId, input)` — Valida que a sprint está em `PLANNING` (`409 SPRINT_NOT_IN_PLANNING`) e que o membro pertence ao workspace; recalcula e faz `upsert`.
  - `removeSprintMemberCapacity(userId, workspaceId, sprintId, memberId)` — Valida `PLANNING` e remove registro de `SprintMemberCapacity`.

#### [NEW] `backend/src/views/sprintView.ts`
- `SprintView.summary(sprint)` — Converte datas (`YYYY-MM-DD`), `Decimal` → `number`, soma `totalCapacityPoints`, `totalCapacityHours` e `memberCount`.
- `SprintView.capacityDetail(sprint, workspace, unallocatedActiveMembers)` — Retorna sprint + array detalhado de participantes (`availableDays`, `hoursPerDay`, `focusFactor`, `rawHours`, `focusedHours`, `calculatedPoints`, `manualPointsOverride`, `effectivePoints`) + `totals` (`rawHours`, `focusedHours`, `capacityPoints`) + lista `availableMembersToAdd`.

#### [NEW] `backend/src/controllers/sprintController.ts`
- `list`, `create`, `update`, `getCapacity`, `upsertMemberCapacity`, `removeMemberCapacity`.

#### [MODIFY] `backend/src/routes/workspaceRoutes.ts`
- Registrar rotas de `/members` e `/sprints` sob `workspaceRouter` (já protegido por `requireAuth`).

#### [NEW] `backend/src/models/memberModel.test.ts` e `backend/src/models/sprintModel.test.ts`
- Testes unitários de `createMemberSchema`/`updateMemberSchema`, `MemberView` (herança de fator de foco vs. foco individual), `countBusinessDays`, `createSprintSchema` (validação `endDate > startDate`), `upsertSprintMemberCapacitySchema` e `SprintView.capacityDetail` (soma consolidada com override manual).

---

### 2. Frontend MVC (`frontend/src/`)

#### [MODIFY] `frontend/src/models/types.ts`
- Adicionar tipos `TeamMemberItem`, `CreateMemberPayload`, `UpdateMemberPayload`, `SprintSummary`, `CreateSprintPayload`, `SprintCapacityMemberItem`, `SprintCapacityDetail`, `UpsertSprintCapacityPayload`.

#### [NEW] `frontend/src/models/memberModel.ts`
- Chamadas HTTP (`fetchWorkspaceMembers`, `createWorkspaceMember`, `updateWorkspaceMember`) + helper puro `previewMemberDefaultCapacity` para exibir prévia instantânea no formulário de cadastro/edição de membro.

#### [NEW] `frontend/src/models/sprintModel.ts` e `frontend/src/models/sprintModel.test.ts`
- Chamadas HTTP (`fetchWorkspaceSprints`, `createWorkspaceSprint`, `updateWorkspaceSprint`, `fetchSprintCapacity`, `upsertSprintMemberCapacity`, `removeSprintMemberCapacity`).
- Helper puro `countBusinessDaysIso(startIso, endIso)` para sugestão automática de dias úteis no formulário de criação de sprint (com testes unitários em Vitest).

#### [NEW] `frontend/src/controllers/useTeamController.ts`
- Gerencia listagem de membros (com filtro `includeInactive`), criação, edição, ativação/inativação e feedback visual.

#### [NEW] `frontend/src/controllers/useSprintCapacityController.ts`
- Gerencia listagem/seleção de sprint, criação de nova sprint, edição inline da capacidade de cada membro (dias disponíveis, horas/dia, fator de foco, override manual de pontos), adição de membro ausente e remoção de participante com invalidação automática das queries.

#### [NEW] `frontend/src/views/pages/TeamCapacityView.tsx`
- Tela unificada para `/team` com duas abas bem claras:
  1. **Membros do Time (`US-03`):**
     - Formulário de cadastro/edição com seleção de papel, horas/dia e toggle "Usar fator de foco padrão do time vs. Fator individual", mostrando prévia da capacidade padrão em tempo real;
     - Tabela de membros com badge de foco (`Herdado` / `Individual`), capacidade padrão (horas focadas e pontos), status (`Ativo`/`Inativo`), botão de editar e botão de inativar/reativar + checkbox "Exibir inativos".
  2. **Capacidade por Sprint (`US-04` + criação `US-05`):**
     - Seletor da Sprint + modal/painel "+ Nova Sprint" (com cálculo automático de dias úteis a partir das datas);
     - Cards consolidados no topo: **Horas Brutas**, **Horas Focadas** e **Capacidade Total (Story Points)**;
     - Tabela editável por membro (dias disponíveis, horas/dia, fator de foco da sprint, override manual de pontos, horas focadas e pontos efetivos), botão de salvar linha, botão de remover da sprint e seletor para adicionar membro ativo ainda não alocado.

#### [MODIFY] `frontend/src/App.tsx`
- Substituir o placeholder da rota `/team` por `TeamCapacityView`.

---

## Verification Plan

### Automated Tests
1. **Backend (`backend/`):**
   - `npm test` — Executar todos os testes existentes (15) + novos testes de `memberModel.test.ts` e `sprintModel.test.ts`.
   - `npm run build` — Compilação TypeScript (`tsc`) sem erros.
2. **Frontend (`frontend/`):**
   - `npm test` — Executar todos os testes existentes (4) + novo `sprintModel.test.ts`.
   - `npm run build` — `tsc -b && vite build` sem erros.

### Manual Verification (Com Docker Desktop + PostgreSQL ativos)
1. Acessar `/team` → aba **Membros do Time**:
   - Cadastrar 3 membros (ex.: um herdando foco do workspace e outro com foco individual `60%`) e conferir a prévia e a tabela.
   - Inativar 1 membro e confirmar que ele some da visão padrão e reaparece ao marcar "Exibir inativos".
2. Ir para a aba **Capacidade por Sprint**:
   - Clicar em **Nova Sprint**, escolher datas (confirmar cálculo automático de dias úteis) e criar → verificar que apenas os 2 membros ativos foram pré-alocados.
   - Reduzir os dias disponíveis de 1 membro (simulando férias) e testar override manual de pontos → confirmar recálculo imediato de Horas Brutas, Horas Focadas e Capacidade Total persistido após `F5`.
