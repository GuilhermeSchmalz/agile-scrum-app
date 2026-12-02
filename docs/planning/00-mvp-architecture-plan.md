# Plano de Especificação e Arquitetura do MVP — `agile-scrum-app`

## Goal Description
Consolidar os **Requisitos Funcionais (RF)**, **Regras de Negócio (RN)**, **Requisitos Não Funcionais (RNF)**, **Histórias de Usuário (US)**, o **Modelo de Dados (ER)** e a **Arquitetura MVC em dois projetos separados** para inicializar o projeto **`agile-scrum-app`** em `C:\Users\guilh\OneDrive\Documentos\Projects\agile-scrum-app`.

O núcleo do produto é a **Sprint Planning orientada à capacidade real**, integrando:
- **Módulo de Baseline (Story Points × Horas) e Coeficientes de Foco** para traduzir disponibilidade real em capacidade de entrega;
- **Barra de carga total da Sprint e barra de carga individual por membro** em tempo real;
- **Gestão do Backlog, Tasks e Esforços**;
- **Acompanhamento enxuto das cerimônias** de Daily Scrum, Sprint Review e Retrospectiva.

---

## User Review Required (Resumo das Decisões Fechadas)

> [!IMPORTANT]
> Todas as decisões de produto e arquitetura foram fechadas e refletidas neste plano. Clique em **Proceed / Aprovar** para iniciarmos o scaffold completo dos projetos:
> - **Diretório e Nome:** `C:\Users\guilh\OneDrive\Documentos\Projects\agile-scrum-app`
> - **Arquitetura:** **Dois projetos independentes (`backend/` e `frontend/`)** estruturados no padrão **Model-View-Controller (MVC)**.
> - **Banco de Dados:** **PostgreSQL 16 local via Docker Compose**, modelado com compatibilidade total para migração futura ao **AWS Aurora PostgreSQL** (UUIDs padrão, tipos `DECIMAL`, sem extensões proprietárias, suporte nativo a SSL/RDS Proxy via `DATABASE_URL`).
> - **Autenticação:** E-mail e senha no MVP (hash seguro + JWT em cookie `HttpOnly`), com tabela `AuthAccount` pronta para OAuth na v2.
> - **Baseline & Capacidade:** Módulo de baseline Pontos × Horas + Coeficientes de Foco (time e individual) + **Barra de carga individual por membro** como requisitos `Must`.

---

## Personas do MVP

| Persona | Papel nas Cerimônias | Principal Necessidade |
| :--- | :--- | :--- |
| **Scrum Master / Facilitador** | Conduz Planning, Daily, Review e Retrospectiva | Ajustar foco/disponibilidade do time, projetar a tela de Planning e acompanhar impedimentos e ações sem fricção. |
| **Product Owner (PO)** | Mantém o Backlog e define o Sprint Goal | Priorizar tasks, enxergar rapidamente o que cabe na sprint e validar entregas na Review. |
| **Membro do Time (Dev / QA / Design)** | Estima esforços, executa tasks e participa das cerimônias | Visualizar sua barra de carga individual (pontos e horas), atualizar status na Daily e contribuir na Retrospectiva. |

---

## Fluxo do Ciclo da Sprint no MVP

```mermaid
flowchart LR
    A["1. Baseline Pontos x Horas & Fator de Foco"] --> B["2. Membros (Jornada & Foco Individual)"]
    B --> C["3. Nova Sprint (Dias Uteis & Ausencias)"]
    C --> D["4. Backlog & Estimativa de Tasks"]
    D --> E["5. Sprint Planning (Carga Total + Por Membro)"]
    E --> F["6. Iniciar Sprint (Snapshot)"]
    F --> G["7. Daily Scrum (Status + Impedimentos)"]
    G --> H["8. Review (Planejado x Entregue + Carry-over)"]
    H --> I["9. Retrospectiva (Bem / Melhorar / Acoes)"]
    I -.->|"Acoes pendentes & carry-over"| C
```

---

## Requisitos Funcionais (RF)

Prioridades (MoSCoW): **Must** = Essencial no MVP | **Should** = Altamente desejável no MVP.

### 1. Acesso e Workspace
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-01** | Cadastro, login e logout via **e-mail e senha** (arquitetura preparada para OAuth na v2). | Must |
| **RF-02** | Criação e seleção de Workspace/Time onde configurações, membros, backlog e sprints ficam isolados. | Must |

### 2. Baseline (Pontos × Horas) e Coeficientes de Foco
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-03** | Módulo de **Configuração de Baseline do Workspace**: duração padrão da sprint (dias úteis), jornada padrão (horas/dia), **coeficiente de foco padrão do time** (ex.: `0.70`) e **equivalência linear base** (ex.: `1 pt = 4h`). | Must |
| **RF-04** | **Tabela de Baseline por pontuação** configurável (ex.: `1pt=2h, 2pt=4h, 3pt=6h, 5pt=12h, 8pt=20h, 13pt=32h`), usando fallback para a razão linear padrão em valores customizados. | Must |

### 3. Gestão de Membros e Capacidade
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-05** | CRUD e inativação de membros com nome, papel/especialidade, jornada diária padrão e **coeficiente de foco individual** (opcional — herda do workspace). | Must |
| **RF-06** | Configuração da participação e disponibilidade de cada membro por sprint (dias disponíveis, ajuste de fator de foco da sprint e override manual opcional de pontos). | Must |
| **RF-07** | Cálculo automático, por membro e consolidado, de **Horas Brutas**, **Horas Focadas** e **Capacidade em Pontos**. | Must |

### 4. Gestão de Sprints
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-08** | CRUD de Sprints com nome, data início/fim, dias úteis, **Sprint Goal** e status (`PLANNING`, `ACTIVE`, `COMPLETED`). | Must |
| **RF-09** | Garantir apenas **uma Sprint `ACTIVE`** por vez dentro de um mesmo Workspace. | Must |
| **RF-10** | Histórico consultável das Sprints concluídas com métricas, tasks e registros de cerimônias. | Must |

### 5. Gestão de Backlog e Tasks (Esforços)
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-11** | CRUD e priorização de tasks no Backlog com título, descrição, **esforço (pontos)**, **horas equivalentes** (via baseline), prioridade, responsável opcional e status (`TODO`, `IN_PROGRESS`, `DONE`). | Must |
| **RF-12** | Edição inline rápida de **esforço (pontos)** e **responsável** na listagem, com presets da tabela de baseline ou valor livre. | Must |
| **RF-13** | Busca e filtros por texto, status, responsável ou "Sem estimativa". | Should |

### 6. Cerimônia: Sprint Planning
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-14** | Tela dedicada de **Sprint Planning** (split-view Backlog ↔ Sprint) com movimentação via drag-and-drop ou ação rápida. | Must |
| **RF-15** | **Painel de Capacidade Total em tempo real** (pontos e horas focadas vs. comprometido, saldo/excedente e faixas visuais de ocupação). | Must |
| **RF-16** | **Barras de Carga Individual por Membro em tempo real** (pontos/horas atribuídos vs. capacidade individual, percentual, alerta de sobrecarga e indicador de tasks sem responsável). | Must |
| **RF-17** | **Iniciar Sprint** gravando snapshot imutável da capacidade inicial (pontos e horas focadas) e dos pontos planejados. | Must |

### 7. Cerimônia: Daily Scrum, Sprint Review e Retrospectiva
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-18** | Visão de **Daily Scrum** da Sprint ativa agrupável por **Status** ou por **Membro**, com atualização rápida de status. | Must |
| **RF-19** | Registro e resolução de **Impedimentos** (com vínculo opcional a task/membro) e **timer regressivo opcional** (15 min). | Should |
| **RF-20** | Tela de **Sprint Review** comparando Capacidade Inicial, Pontos Planejados (snapshot) e Pontos Entregues (`DONE`), com taxa de entrega (%) e listas de entregues vs. pendentes. | Must |
| **RF-21** | **Encerrar Sprint** com decisão atômica de *carry-over* (mover pendentes para o Backlog ou próxima Sprint em `PLANNING`). | Must |
| **RF-22** | Quadro de **Retrospectiva** por sprint (*O que foi bem*, *O que pode melhorar*, *Itens de ação* com checkbox e exibição de ações pendentes da sprint anterior). | Must |

---

## Regras de Negócio (RN)

- **RN-01 (Cálculo de Capacidade):**
  - `Horas Brutas = Dias Disponíveis × Horas/Dia`
  - `Horas Focadas = Horas Brutas × Coeficiente de Foco Efetivo` (`0.10` a `1.00`)
  - `Capacidade Calculada (pts) = Horas Focadas / Horas por Ponto (Baseline)` *(1 casa decimal)*
  - `Capacidade Efetiva = manualPointsOverride ?? Capacidade Calculada`
- **RN-02 (Conversão Task → Horas):** Busca correspondência exata em `EffortBaseline(workspaceId, storyPoints)`; se não existir, aplica `effortPoints × workspace.hoursPerStoryPoint`.
- **RN-03 (Inativação de Membro):** Remove pré-seleção em novas sprints preservando histórico de sprints anteriores/ativas.
- **RN-04 (Sobrecarga sem Bloqueio):** Nunca bloqueia alocação `> 100%` (total ou individual); exibe alerta visual explícito e confirmação ao iniciar a sprint.
- **RN-05 (Snapshot Imutável):** Alterações futuras na baseline, foco ou escopo não modificam o snapshot da sprint iniciada.
- **RN-06 (Velocity):** Contabiliza exclusivamente o esforço das tasks com status `DONE` no momento do encerramento.

---

## Requisitos Não Funcionais (RNF)

| ID | Categoria | Requisito e Critério Técnico |
| :--- | :--- | :--- |
| **RNF-01** | **Usabilidade** | Layout legível para projeção/compartilhamento de tela (`1280×720` a `1920×1080`), alto contraste e ações principais em até 2 cliques. |
| **RNF-02** | **Performance** | Atualização otimista das barras de capacidade (total e individual) em `< 100ms`; endpoints CRUD `< 300ms` (p95). |
| **RNF-03** | **Persistência & Cloud-Readiness** | PostgreSQL 16 com integridade referencial, transações ACID e 100% compatível com **AWS Aurora PostgreSQL** (sem dependências locais ou extensões não suportadas, SSL configurável via env). |
| **RNF-04** | **Segurança** | Senhas com `bcryptjs`, JWT em cookie `HttpOnly` + `SameSite=Lax`, validação Zod nos controllers e isolamento por `workspaceId`. |
| **RNF-05** | **Auth OAuth-ready** | Separação `User` ↔ `AuthAccount` para plugar OAuth na v2 sem refatoração destrutiva. |
| **RNF-06** | **Acessibilidade** | Contraste WCAG AA (4.5:1), indicadores de sobrecarga com ícone + texto/percentual e suporte a teclado. |
| **RNF-07** | **Testabilidade** | Motor de cálculo de domínio (baseline, foco, capacidade, sobrecarga, velocity) isolado na camada Model com testes unitários automatizados (`Vitest`). |

---

## Histórias de Usuário (Resumo dos Épicos — US-01 a US-12)

1. **Épico 1 — Acesso, Workspace e Baseline:**
   - **US-01:** Cadastro e login com e-mail/senha + criação inicial do Workspace (`RF-01, RF-02`).
   - **US-02:** Configuração da Baseline Pontos × Horas e Coeficiente de Foco padrão (`RF-03, RF-04, RN-01, RN-02`).
2. **Épico 2 — Membros e Capacidade da Sprint:**
   - **US-03:** Cadastro/edição/inativação de membros com fator de foco individual (`RF-05, RN-03`).
   - **US-04:** Ajuste de dias disponíveis, fator de foco e override por membro em cada sprint (`RF-06, RF-07, RN-01`).
3. **Épico 3 — Sprints e Backlog:**
   - **US-05:** Criação de sprints, unicidade de sprint ativa e histórico (`RF-08, RF-09, RF-10`).
   - **US-06:** CRUD de tasks no backlog com edição inline de pontos e horas equivalentes pela baseline (`RF-11, RF-12, RF-13, RN-02`).
4. **Épico 4 — Sprint Planning:**
   - **US-07:** Movimentação Backlog ↔ Sprint lado a lado (`RF-14`).
   - **US-08:** Painel de Capacidade Total + **Barras de Carga Individual por Membro** em tempo real (`RF-15, RF-16, RN-04`).
   - **US-09:** Definição de Sprint Goal e Início da Sprint com snapshot imutável (`RF-17, RN-04, RN-05`).
5. **Épico 5 — Daily, Review e Retrospectiva:**
   - **US-10:** Quadro da Daily (Por Status / Por Membro), Impedimentos e Timer 15 min (`RF-18, RF-19`).
   - **US-11:** Sprint Review (Planejado vs. Entregue) e Encerramento com carry-over atômico (`RF-20, RF-21, RN-05, RN-06`).
   - **US-12:** Quadro de Retrospectiva com 3 colunas e continuidade de ações pendentes (`RF-22`).

*(As descrições completas "Como / quero / para" e todos os critérios de aceitação em checklist serão gravados em `docs/USER_STORIES.md` e `docs/PRD.md`.)*

---

## Modelo de Dados (Diagrama ER — Compatível com PostgreSQL 16 & AWS Aurora PostgreSQL)

```mermaid
erDiagram
    User ||--o{ AuthAccount : "possui"
    User ||--o{ WorkspaceMembership : "participa"
    Workspace ||--o{ WorkspaceMembership : "contem"
    Workspace ||--o{ EffortBaseline : "define"
    Workspace ||--o{ TeamMember : "possui"
    Workspace ||--o{ Sprint : "gerencia"
    Workspace ||--o{ Task : "mantem"

    Sprint ||--o{ SprintMemberCapacity : "aloca"
    TeamMember ||--o{ SprintMemberCapacity : "disponibilidade"
    Sprint ||--o{ Task : "inclui"
    TeamMember ||--o{ Task : "responsavel"
    Sprint ||--o{ Impediment : "registra"
    Task ||--o{ Impediment : "bloqueia"
    TeamMember ||--o{ Impediment : "reporta"
    Sprint ||--o{ RetroCard : "possui"
    TeamMember ||--o{ RetroCard : "dono_acao"

    User {
        uuid id PK
        string name
        string email UK
        string passwordHash
        datetime createdAt
    }

    AuthAccount {
        uuid id PK
        uuid userId FK
        string provider
        string providerAccountId
        datetime createdAt
    }

    Workspace {
        uuid id PK
        string name
        int defaultSprintDays
        decimal defaultHoursPerDay
        decimal defaultFocusFactor
        decimal hoursPerStoryPoint
        datetime createdAt
    }

    WorkspaceMembership {
        uuid id PK
        uuid userId FK
        uuid workspaceId FK
        string role
    }

    EffortBaseline {
        uuid id PK
        uuid workspaceId FK
        decimal storyPoints
        decimal estimatedHours
    }

    TeamMember {
        uuid id PK
        uuid workspaceId FK
        string name
        string roleTitle
        decimal defaultHoursPerDay
        decimal defaultFocusFactor
        boolean isActive
        datetime createdAt
    }

    Sprint {
        uuid id PK
        uuid workspaceId FK
        string name
        string goal
        date startDate
        date endDate
        int workingDays
        string status
        decimal plannedPointsSnapshot
        decimal initialCapacityPointsSnapshot
        decimal initialCapacityHoursSnapshot
        decimal deliveredPoints
        datetime startedAt
        datetime completedAt
    }

    SprintMemberCapacity {
        uuid id PK
        uuid sprintId FK
        uuid teamMemberId FK
        decimal availableDays
        decimal hoursPerDay
        decimal focusFactor
        decimal calculatedHours
        decimal calculatedPoints
        decimal manualPointsOverride
    }

    Task {
        uuid id PK
        uuid workspaceId FK
        uuid sprintId FK
        uuid assigneeId FK
        string title
        string description
        decimal effortPoints
        decimal estimatedHours
        string priority
        string status
        int orderIndex
        datetime createdAt
    }

    Impediment {
        uuid id PK
        uuid sprintId FK
        uuid taskId FK
        uuid teamMemberId FK
        string description
        string status
        datetime createdAt
        datetime resolvedAt
    }

    RetroCard {
        uuid id PK
        uuid sprintId FK
        uuid assigneeId FK
        string category
        string content
        boolean isCompleted
        datetime createdAt
    }
```

### Compatibilidade AWS Aurora PostgreSQL
- Uso da imagem oficial `postgres:16-alpine` localmente (alinhada às versões suportadas pelo Aurora PostgreSQL 16.x).
- Chaves primárias UUID geradas de forma padrão (`@default(uuid())`) e colunas monetárias/fracionárias em `DECIMAL(6,2)` / `DECIMAL(5,2)`.
- Configuração via `DATABASE_URL` no `.env`, com exemplo documentado no `.env.example` para conexão segura via SSL (`?sslmode=require`) e pooler/RDS Proxy no AWS Aurora.
- Migrations versionadas em SQL puro pelo Prisma (`prisma/migrations/`), aplicáveis diretamente em ambientes locais, staging e Aurora via `prisma migrate deploy`.

---

## Arquitetura MVC — Dois Projetos Separados

```mermaid
flowchart TB
    subgraph FE["Projeto Frontend (React + Vite + Tailwind — MVC)"]
        FV["Views (Pages & UI Components)"]
        FC["Controllers (Screen Hooks & State Orchestration)"]
        FM["Models (Domain Types, API Clients & Optimistic Calculators)"]
        FV <--> FC
        FC <--> FM
    end

    subgraph BE["Projeto Backend (Node.js + Express + Prisma — MVC)"]
        BR["Routes (/api/v1/*) & Middlewares (Auth/Validation)"]
        BC["Controllers (Request Orchestration)"]
        BM["Models (Prisma Repositories + Capacity/Baseline Domain Logic)"]
        BV["Views (Response Serializers / ViewModels / DTOs)"]
        BR --> BC
        BC --> BM
        BC --> BV
    end

    DB[("PostgreSQL 16 Local (Docker) / AWS Aurora PostgreSQL")]

    FM <-->|"REST JSON + HttpOnly Cookie"| BR
    BM <--> DB
```

| Projeto | Stack | Responsabilidade MVC |
| :--- | :--- | :--- |
| **`backend/`** | Node.js 26 + TypeScript + Express + Prisma ORM + Zod + bcryptjs + jsonwebtoken + Vitest | **Model:** schema Prisma, repositórios e motor de cálculo (`capacityCalculator`). **Controller:** orquestração HTTP, validações e regras de cerimônias. **View:** formatadores/DTOs JSON padronizados (`*View.ts`) garantindo contratos estáveis e seguros. |
| **`frontend/`** | React 19 + TypeScript + Vite + Tailwind CSS + React Router + TanStack Query + @dnd-kit + Lucide Icons + Vitest | **Model:** contratos de domínio, clientes HTTP (`apiClient`) e helpers de cálculo imediato na UI. **Controller:** hooks de controle por cerimônia/tela (`usePlanningController`, etc.). **View:** páginas e componentes visuais desacoplados de chamadas HTTP diretas. |

---

## Proposed Changes (Inicialização dos Projetos)

Todos os arquivos abaixo serão criados em `C:\Users\guilh\OneDrive\Documentos\Projects\agile-scrum-app\`:

### Raiz & Infraestrutura
- `[NEW] docker-compose.yml` — Container `postgres:16-alpine` com volume persistente, credenciais via `.env` e healthcheck.
- `[NEW] .gitignore` — Regras globais para Node, Prisma, Vite e arquivos `.env`.
- `[NEW] README.md` — Guia de arquitetura MVC, instruções para rodar PostgreSQL via Docker, backend e frontend, e notas para deploy no AWS Aurora PostgreSQL.
- `[NEW] docs/PRD.md` — Especificação completa dos RFs, RNs e RNFs.
- `[NEW] docs/USER_STORIES.md` — Todas as 12 Histórias de Usuário detalhadas com critérios de aceitação.

---

### Projeto 1: `backend/` (Express + TypeScript + Prisma — MVC)
- `[NEW] backend/package.json`, `backend/tsconfig.json`, `backend/.env.example`, `backend/vitest.config.ts`
- `[NEW] backend/prisma/schema.prisma` — Schema completo com todas as 11 entidades do Diagrama ER + índices compostos e constraints.
- `[NEW] backend/src/config/env.ts` e `backend/src/config/database.ts` — Leitura segura de variáveis de ambiente (com suporte a SSL/Aurora) e instância PrismaClient.
- `[NEW] backend/src/models/capacityCalculator.ts` + `backend/src/models/capacityCalculator.test.ts` — Motor puro da camada Model (`RN-01` a `RN-06`: horas brutas, horas focadas, conversão via baseline, override manual, carga individual/total e status de alerta) com suíte de testes unitários.
- `[NEW] backend/src/views/httpView.ts` — Padrão de View/Serializer JSON de sucesso, erro e saúde da API.
- `[NEW] backend/src/controllers/healthController.ts` — Controller inicial validando API + conectividade com PostgreSQL.
- `[NEW] backend/src/routes/index.ts` e `backend/src/app.ts` / `backend/src/server.ts` — Bootstrap do servidor Express estruturado por MVC (com pastas `models/`, `views/`, `controllers/`, `routes/`, `middlewares/` prontas para implementação incremental das US).

---

### Projeto 2: `frontend/` (React + TypeScript + Vite + Tailwind — MVC)
- `[NEW] frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/index.html`, `frontend/.env.example`
- `[NEW] frontend/src/models/types.ts` e `frontend/src/models/apiClient.ts` — Tipos de domínio do MVP (Workspace, Baseline, Member, Sprint, Task, Impediment, RetroCard) e cliente HTTP configurado para cookies `HttpOnly`.
- `[NEW] frontend/src/models/capacityModel.ts` + `frontend/src/models/capacityModel.test.ts` — Cálculos otimistas da barra total e barra individual por membro na UI.
- `[NEW] frontend/src/controllers/useAppNavigationController.ts` e `frontend/src/controllers/useHealthController.ts` — Controllers base de navegação das cerimônias e status da API.
- `[NEW] frontend/src/views/layouts/AppLayoutView.tsx` — Layout principal responsivo (sidebar com módulos: *Planning*, *Backlog*, *Daily*, *Review*, *Retrospectiva*, *Time & Capacidade*, *Baseline & Foco*).
- `[NEW] frontend/src/views/pages/*View.tsx` — Views iniciais estruturadas para cada módulo do MVP (com rotas configuradas em `App.tsx`) prontas para conectarmos os fluxos completos na sequência.

---

## Verification Plan

### Automated Tests
1. **Validação do Schema Prisma (`backend/`):**
   - `npx prisma validate` e `npx prisma generate` em `backend/`.
2. **Testes Unitários do Motor de Capacidade & Baseline (`backend/` e `frontend/`):**
   - `npm test` em `backend/` (testando `capacityCalculator.ts`: foco padrão vs. individual, tabela de baseline vs. fallback linear, override manual, sobrecarga `> 100%`, tasks sem estimativa).
   - `npm test` em `frontend/` (testando `capacityModel.ts`: cálculo das barras de carga total e individual por membro).
3. **Build & Typecheck de ambos os projetos:**
   - `npm run build` em `backend/` (compilação TypeScript `tsc`).
   - `npm run build` em `frontend/` (`tsc && vite build`).

### Manual Verification
1. Conferir `docker compose config` para validar a definição do serviço PostgreSQL 16 (Aurora-compatible).
2. Caso o Docker Desktop esteja rodando no momento, subir o container (`docker compose up -d`), verificar healthcheck do PostgreSQL e validar a rota `/api/v1/health` do backend + carregamento inicial da interface React no frontend.
