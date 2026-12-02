# Plano de Implementação — Épico 1 (`US-01` e `US-02`)

## Goal Description
Implementar ponta a ponta (Backend MVC + Frontend MVC) o **Épico 1** do `agile-scrum-app`:
1. **`US-01` — Autenticação com E-mail e Senha + Workspace:** Cadastro de usuário (criando automaticamente seu primeiro Workspace e a tabela padrão de Baseline em transação única), login com JWT em cookie `HttpOnly`, logout, consulta de sessão ativa e proteção de rotas internas.
2. **`US-02` — Módulo de Baseline (Pontos × Horas) e Coeficiente de Foco:** API e interface completa para configurar duração padrão da sprint, jornada diária, coeficiente de foco do time, taxa linear `horas/ponto` e tabela editável de equivalência (`EffortBaseline`), com recálculo automático apenas em Sprints em `PLANNING` e Backlog (preservando snapshots de Sprints `ACTIVE`/`COMPLETED`, conforme `RN-05`).

---

## User Review Required

> [!IMPORTANT]
> **Decisões de comportamento para validar antes da execução:**
> 1. **Proteção de rotas no Frontend (`US-01`):** A partir deste épico, rotas internas (`/planning`, `/baseline`, `/backlog`, etc.) exigirão sessão autenticada e redirecionarão usuários sem login para `/login`.
> 2. **Sessão via Cookie `HttpOnly`:** O token JWT será gravado em cookie `agile_scrum_token` (`HttpOnly`, `SameSite=Lax`, `Secure` em produção), sem armazenamento em `localStorage`, garantindo maior segurança contra XSS (`RNF-04`).
> 3. **Docker Desktop (PostgreSQL local):** Verifiquei que o Docker Desktop ainda está parado na sua máquina. Podemos implementar todo o código e validar com testes unitários + builds agora, e assim que você abrir o Docker Desktop rodamos `docker compose up -d` e `npx prisma migrate dev --name init` para testar o fluxo completo com banco real.

---

## Fluxo de Arquitetura — Épico 1 (MVC)

```mermaid
sequenceDiagram
    actor User as Usuário
    participant View as Frontend View (LoginView / BaselineSettingsView)
    participant Ctrl as Frontend Controller (useAuth / useBaseline)
    participant API as Backend Routes & AuthMiddleware
    participant BCtrl as Backend Controller (Auth / Baseline)
    participant BMod as Backend Model (Prisma + CapacityCalculator)
    participant BView as Backend View (AuthView / BaselineView)

    User->>View: Cadastro / Login (email + senha)
    View->>Ctrl: submit()
    Ctrl->>API: POST /api/v1/auth/register ou /login (credentials: include)
    API->>BCtrl: AuthController.register/login
    BCtrl->>BMod: Valida Zod + bcryptjs + Prisma $transaction
    BMod-->>BCtrl: User + Workspace + EffortBaseline
    BCtrl->>BView: AuthView.session(user, workspaces)
    BCtrl-->>Ctrl: Set-Cookie: agile_scrum_token (HttpOnly) + JSON
    Ctrl-->>View: Redireciona para /baseline ou /planning

    User->>View: Edita Fator de Foco e Tabela Pontos x Horas
    View->>Ctrl: saveBaseline(payload)
    Ctrl->>API: PUT /api/v1/workspaces/:id/baseline (cookie JWT)
    API->>BCtrl: requireAuth -> BaselineController.update
    BCtrl->>BMod: Valida membership + atualiza Workspace/Baseline + recalcula PLANNING/Backlog
    BMod-->>BCtrl: Workspace atualizado
    BCtrl->>BView: BaselineView.detail(workspace)
    BCtrl-->>Ctrl: JSON atualizado
    Ctrl-->>View: Atualiza cache TanStack Query + feedback de sucesso
```

---

## Contratos REST do Épico 1 (`/api/v1`)

| Método | Rota | Auth | Responsabilidade |
| :--- | :--- | :---: | :--- |
| `POST` | `/auth/register` | Pública | Cria `User`, `Workspace`, `WorkspaceMembership (OWNER)` e `EffortBaseline` padrão; seta cookie JWT. |
| `POST` | `/auth/login` | Pública | Valida e-mail/senha (`bcryptjs`); retorna `401` genérico em caso de erro; seta cookie JWT. |
| `POST` | `/auth/logout` | Pública | Limpa cookie `agile_scrum_token`. |
| `GET` | `/auth/me` | Cookie JWT | Retorna usuário autenticado + lista de workspaces do usuário. |
| `GET` | `/workspaces/:workspaceId/baseline` | Cookie JWT | Retorna configurações de foco/jornada, `effortBaselines` ordenados e prévia de capacidade padrão por membro. |
| `PUT` | `/workspaces/:workspaceId/baseline` | Cookie JWT | Atualiza parâmetros + tabela `EffortBaseline` em transação e recalcula capacidades de sprints `PLANNING` e horas estimadas do Backlog/Planning. |
| `POST` | `/workspaces/:workspaceId/baseline/reset` | Cookie JWT | Restaura tabela `EffortBaseline` para o padrão Fibonacci (`1→2h, 2→4h, 3→6h, 5→12h, 8→20h, 13→32h`). |

---

## Proposed Changes

### 1. Backend MVC (`backend/src/`)

#### [NEW] `backend/src/models/authModel.ts`
- Schemas Zod:
  - `registerSchema`: `name` (2..120), `email` (email lowercase/trim), `password` (mín. 8 chars), `workspaceName` (opcional, default `"Meu Time Scrum"`).
  - `loginSchema`: `email`, `password`.
- Helpers de segurança:
  - `hashPassword(plain)` / `verifyPassword(plain, hash)` usando `bcryptjs` (salt rounds `10`).
  - `signAuthToken({ userId, email })` / `verifyAuthToken(token)` usando `jsonwebtoken` + `env.JWT_SECRET`.
- Persistência (`Prisma`):
  - `registerUserWithDefaultWorkspace`: verifica unicidade do e-mail (`409 EMAIL_ALREADY_IN_USE`) e cria em `prisma.$transaction` o `User`, `Workspace`, `WorkspaceMembership (OWNER)` e os 6 registros de `DEFAULT_EFFORT_BASELINE`.
  - `authenticateUser`: busca usuário por e-mail e valida senha (`401 INVALID_CREDENTIALS`).
  - `getUserSessionById`: carrega usuário e seus workspaces.

#### [NEW] `backend/src/views/authView.ts`
- `AuthView.user(user)` — Expõe apenas `{ id, name, email, createdAt }` (nunca expõe `passwordHash`).
- `AuthView.session(user, memberships)` — Retorna `{ user, workspaces, activeWorkspaceId }`.

#### [NEW] `backend/src/middlewares/authMiddleware.ts`
- Define tipagem `AuthenticatedRequest` (`req.auth = { userId: string; email: string }`).
- `requireAuth`: lê `req.cookies.agile_scrum_token`, verifica JWT e lança `AppError(401, 'UNAUTHORIZED', ...)` se inválido/ausente.

#### [NEW] `backend/src/controllers/authController.ts`
- Orquestra `register`, `login`, `logout` e `me`.
- Configura cookie `agile_scrum_token` com `httpOnly: true`, `sameSite: 'lax'`, `secure: env.NODE_ENV === 'production'`, `maxAge: 7 * 24 * 60 * 60 * 1000`.

#### [NEW] `backend/src/models/baselineModel.ts`
- Schemas Zod:
  - `effortBaselineEntrySchema`: `{ storyPoints: number (>0), estimatedHours: number (>0) }`.
  - `updateBaselineSchema`: `defaultSprintDays` (int `1..30`), `defaultHoursPerDay` (`1..16`), `defaultFocusFactor` (`0.10..1.00`), `hoursPerStoryPoint` (`0.5..40`), `effortBaselines` (array não vazio sem `storyPoints` duplicados).
- `assertWorkspaceMember(userId, workspaceId)` — Valida pertencimento via `WorkspaceMembership` (`403 FORBIDDEN` se não for membro).
- `getWorkspaceBaseline(userId, workspaceId)` — Busca `Workspace` + `effortBaselines` ordenados.
- `updateWorkspaceBaseline(userId, workspaceId, input)` — Transação atômica:
  1. Atualiza campos do `Workspace`;
  2. Substitui `EffortBaseline` do workspace (`deleteMany` + `createMany`);
  3. Recalcula `calculatedHours` e `calculatedPoints` apenas em `SprintMemberCapacity` de sprints com `status = 'PLANNING'`;
  4. Recalcula `estimatedHours` apenas em `Task` com `effortPoints != null` cujo `sprintId` seja `null` (Backlog) ou pertença a uma sprint com `status = 'PLANNING'` (preservando `RN-05` para sprints `ACTIVE`/`COMPLETED`).
- `resetWorkspaceBaseline(userId, workspaceId)` — Restaura `DEFAULT_EFFORT_BASELINE` e reaplica recálculo em `PLANNING`/Backlog.

#### [NEW] `backend/src/views/baselineView.ts`
- Converte Prisma `Decimal` para `number`, retorna `effortBaselines` ordenados e inclui `defaultMemberPreview` calculado via `calculateMemberCapacity` (`rawHours`, `focusedHours`, `calculatedPoints` para 1 membro trabalhando 100% da sprint padrão).

#### [NEW] `backend/src/controllers/baselineController.ts`
- Orquestra `get`, `update` e `reset`.

#### [NEW] `backend/src/routes/authRoutes.ts` e `backend/src/routes/workspaceRoutes.ts`
#### [MODIFY] `backend/src/routes/index.ts`
- Montar `/auth` (`authRoutes`) e `/workspaces` (`workspaceRoutes`) no `apiRouter`.

#### [NEW] `backend/src/models/authModel.test.ts` e `backend/src/models/baselineModel.test.ts`
- Testes unitários das regras de validação Zod, `bcryptjs`, JWT, `AuthView` (garantia de omitir `passwordHash`), `BaselineView` e rejeição de story points duplicados / fator de foco fora de faixa.

---

### 2. Frontend MVC (`frontend/src/`)

#### [MODIFY] `frontend/src/models/types.ts`
- Adicionar tipos `AuthUser`, `WorkspaceSummary`, `AuthSession`, `BaselineDetail`, `UpdateBaselinePayload`, `DefaultMemberCapacityPreview`.

#### [NEW] `frontend/src/models/authModel.ts`
- Chamadas tipadas ao backend (`fetchCurrentSession`, `loginWithEmail`, `registerWithEmail`, `logoutSession`) usando `apiRequest`.

#### [NEW] `frontend/src/models/baselineModel.ts` e `frontend/src/models/baselineModel.test.ts`
- Chamadas tipadas (`fetchWorkspaceBaseline`, `saveWorkspaceBaseline`, `resetWorkspaceBaseline`).
- Helper puro `simulateDefaultMemberCapacity` e `validateBaselineEntries` para validação e prévia instantânea no formulário antes mesmo de salvar (com testes unitários em Vitest).

#### [NEW] `frontend/src/controllers/useAuthController.ts`
- Hook controller com TanStack Query (`queryKey: ['auth-session']`), mutations de `login`, `register`, `logout`, seleção do `activeWorkspaceId` e exposição de erros legíveis da API.

#### [NEW] `frontend/src/controllers/useBaselineController.ts`
- Hook controller que busca a baseline do workspace ativo, controla o estado editável do formulário (parâmetros gerais + linhas da tabela `EffortBaseline` com adicionar/remover/editar), calcula a prévia em tempo real e executa mutations `save` e `reset` com feedback de sucesso/erro.

#### [NEW] `frontend/src/views/components/ProtectedRouteView.tsx`
- Verifica sessão via `useAuthController()`; exibe estado de carregamento enquanto consulta `/auth/me` e redireciona para `/login` se não autenticado.

#### [MODIFY] `frontend/src/views/pages/LoginView.tsx`
- Alternância limpa entre abas **Entrar** e **Criar Conta** (nome, e-mail, senha, nome do workspace), conectada a `useAuthController`, redirecionando para `/baseline` (ou `/planning`) após autenticação.

#### [NEW] `frontend/src/views/pages/BaselineSettingsView.tsx`
- Tela completa de **Baseline Pontos × Horas & Coeficientes de Foco**:
  - Seção de Parâmetros da Sprint e Foco (Dias úteis padrão, Horas/dia, Slider + input numérico de Coeficiente de Foco `10%–100%`, Horas/Ponto de fallback);
  - Card de **Prévia em Tempo Real** (ex.: `10 dias × 8h = 80h brutas × 70% foco = 56h focadas → 14 pts/sprint`);
  - **Tabela Editável de Equivalência** (adicionar linha, editar Story Points e Horas, remover linha, botão **Restaurar Fibonacci Padrão** e botão **Salvar Configurações**);
  - Aviso explicando `RN-05` (preservação de snapshots de sprints ativas/concluídas).

#### [MODIFY] `frontend/src/views/layouts/AppLayoutView.tsx`
- Mostrar nome do Workspace ativo, usuário autenticado e botão funcional **Sair** (logout).

#### [MODIFY] `frontend/src/App.tsx`
- Envolver rotas internas em `ProtectedRouteView` e substituir o placeholder da rota `/baseline` por `BaselineSettingsView`.

---

## Verification Plan

### Automated Tests
1. **Backend (`backend/`):**
   - `npm test` — Validar `capacityCalculator.test.ts` (6 testes existentes) + novos `authModel.test.ts` e `baselineModel.test.ts`.
   - `npm run build` — Compilação TypeScript estrita (`tsc`) sem erros.
2. **Frontend (`frontend/`):**
   - `npm test` — Validar `capacityModel.test.ts` (2 testes existentes) + novo `baselineModel.test.ts`.
   - `npm run build` — `tsc -b && vite build` sem erros.

### Manual Verification (Quando o Docker Desktop estiver ativo)
1. Subir PostgreSQL e rodar migration inicial:
   ```powershell
   cd C:\Users\guilh\OneDrive\Documentos\Projects\agile-scrum-app
   docker compose up -d
   cd backend
   npx prisma migrate dev --name init
   npm run dev
   ```
2. Em outro terminal, subir o frontend:
   ```powershell
   cd C:\Users\guilh\OneDrive\Documentos\Projects\agile-scrum-app\frontend
   npm run dev
   ```
3. Fluxo E2E no navegador (`http://localhost:5173`):
   - Tentar acessar `/planning` sem login → redireciona para `/login`.
   - Criar conta em `/login` (aba **Criar Conta**) → cria usuário + workspace + baseline padrão e entra no app.
   - Recarregar a página (`F5`) → sessão persiste via cookie `HttpOnly`.
   - Ir em **Baseline & Foco** (`/baseline`), ajustar coeficiente de foco (ex.: `75%`) e editar/adicionar uma linha na tabela Fibonacci → salvar → recarregar página e confirmar persistência no PostgreSQL.
   - Clicar em **Restaurar Padrão** e confirmar restauração.
   - Clicar em **Sair** → sessão limpa e retorno para `/login`.
