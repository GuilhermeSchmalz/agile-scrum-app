# PRD — Agile Scrum App (MVP)

## 1. Visão Geral
O **Agile Scrum App** é uma aplicação web para condução e acompanhamento de cerimônias de Scrum em times ágeis. Seu diferencial no MVP é uma **Sprint Planning orientada à capacidade real**, combinando um módulo de **Baseline (Pontos de Esforço × Horas Trabalhadas)**, **Coeficientes de Foco** (do time e individuais) e **barras de carga em tempo real** (consolidada e individual por membro).

---

## 2. Personas
- **Scrum Master / Facilitador:** Configura baseline, fatores de foco e disponibilidade dos membros; facilita Planning, Daily, Review e Retrospectiva.
- **Product Owner (PO):** Mantém o backlog priorizado, define o Sprint Goal e valida entregas na Review.
- **Membro do Time (Dev / QA / Design):** Estima tasks, acompanha sua barra de carga individual e atualiza andamento na Daily.

---

## 3. Requisitos Funcionais (RF)

### 3.1 Acesso e Workspace
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-01** | Cadastro, login e logout via **e-mail e senha** (arquitetura preparada para OAuth na v2). | Must |
| **RF-02** | Criação e seleção de Workspace/Time isolando configurações, membros, backlog e sprints. | Must |

### 3.2 Baseline (Pontos × Horas) e Coeficientes de Foco
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-03** | Configuração da **Baseline do Workspace**: duração padrão da sprint (dias úteis), jornada padrão (horas/dia), **coeficiente de foco padrão do time** (ex.: `0.70`) e **equivalência linear base** (`hoursPerStoryPoint`, ex.: `1 pt = 4h`). | Must |
| **RF-04** | **Tabela de Baseline por pontuação** configurável (ex.: `1pt=2h, 2pt=4h, 3pt=6h, 5pt=12h, 8pt=20h, 13pt=32h`), com fallback automático para a taxa linear em valores customizados. | Must |

### 3.3 Gestão de Membros e Capacidade
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-05** | CRUD e inativação de membros com nome, papel/especialidade, jornada diária padrão e **coeficiente de foco individual** (opcional — herda do workspace). | Must |
| **RF-06** | Configuração da disponibilidade de cada membro por sprint (dias disponíveis, ajuste de fator de foco da sprint e override manual opcional de pontos). | Must |
| **RF-07** | Cálculo automático, por membro e consolidado, de **Horas Brutas**, **Horas Focadas** e **Capacidade em Pontos**. | Must |

### 3.4 Gestão de Sprints
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-08** | CRUD de Sprints com nome, data início/fim, dias úteis, **Sprint Goal** e status (`PLANNING`, `ACTIVE`, `COMPLETED`). | Must |
| **RF-09** | Permitir apenas **uma Sprint `ACTIVE`** por vez em um mesmo Workspace. | Must |
| **RF-10** | Histórico consultável das Sprints concluídas com métricas, tasks e registros de cerimônias. | Must |

### 3.5 Gestão de Backlog e Tasks (Esforços)
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-11** | CRUD e priorização de tasks com título, descrição, **esforço (pontos)**, **horas equivalentes** (via baseline), prioridade, responsável opcional e status (`TODO`, `IN_PROGRESS`, `DONE`). | Must |
| **RF-12** | Edição inline rápida de **esforço (pontos)** e **responsável** na listagem, com presets da tabela de baseline ou valor livre. | Must |
| **RF-13** | Busca e filtros por texto, status, responsável ou ausência de estimativa. | Should |

### 3.6 Cerimônia: Sprint Planning
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-14** | Tela dedicada de **Sprint Planning** (split-view Backlog ↔ Sprint) com movimentação via drag-and-drop ou ação rápida. | Must |
| **RF-15** | **Painel de Capacidade Total em tempo real** (pontos e horas focadas vs. comprometido, saldo/excedente e faixas visuais de ocupação). | Must |
| **RF-16** | **Barras de Carga Individual por Membro em tempo real** (pontos/horas atribuídos vs. capacidade individual, percentual, alerta de sobrecarga e indicador de tasks sem responsável). | Must |
| **RF-17** | **Iniciar Sprint** gravando snapshot imutável da capacidade inicial (pontos e horas focadas) e dos pontos planejados. | Must |

### 3.7 Daily Scrum, Sprint Review e Retrospectiva
| ID | Requisito | Prioridade |
| :--- | :--- | :--- |
| **RF-18** | Visão de **Daily Scrum** da Sprint ativa agrupável por **Status** ou por **Membro**, com atualização rápida de status. | Must |
| **RF-19** | Registro e resolução de **Impedimentos** (com vínculo opcional a task/membro) e **timer regressivo opcional** (15 min). | Should |
| **RF-20** | Tela de **Sprint Review** comparando Capacidade Inicial, Pontos Planejados (snapshot) e Pontos Entregues (`DONE`), taxa de entrega (%) e listas de entregues vs. pendentes. | Must |
| **RF-21** | **Encerrar Sprint** com decisão atômica de *carry-over* (mover pendentes para o Backlog ou próxima Sprint em `PLANNING`). | Must |
| **RF-22** | Quadro de **Retrospectiva** por sprint (*O que foi bem*, *O que pode melhorar*, *Itens de ação* com checkbox e exibição de ações pendentes da sprint anterior). | Must |

---

## 4. Regras de Negócio (RN)
- **RN-01 (Fórmula de Capacidade):**
  - `Horas Brutas = Dias Disponíveis × Horas/Dia`
  - `Horas Focadas = Horas Brutas × Coeficiente de Foco Efetivo` (`0.10` a `1.00`)
  - `Capacidade Calculada (pts) = Horas Focadas / Horas por Ponto (Baseline)` *(1 casa decimal)*
  - `Capacidade Efetiva (pts) = manualPointsOverride ?? Capacidade Calculada`
- **RN-02 (Conversão Task → Horas):** Busca correspondência exata em `EffortBaseline(workspaceId, storyPoints)`; se não existir, aplica `effortPoints × workspace.hoursPerStoryPoint`.
- **RN-03 (Inativação de Membro):** Remove pré-seleção em novas sprints preservando histórico de sprints anteriores/ativas.
- **RN-04 (Sobrecarga sem Bloqueio):** Nunca bloqueia alocação `> 100%` (total ou individual); exibe alerta visual explícito e confirmação ao iniciar a sprint.
- **RN-05 (Snapshot Imutável):** Alterações futuras na baseline, foco ou escopo não modificam o snapshot da sprint iniciada.
- **RN-06 (Velocity):** Contabiliza exclusivamente o esforço das tasks com status `DONE` no encerramento da sprint.

---

## 5. Requisitos Não Funcionais (RNF)
- **RNF-01 (Usabilidade):** Otimizado para projeção/compartilhamento de tela (`1280×720` a `1920×1080`), alto contraste e ações principais em até 2 cliques.
- **RNF-02 (Performance):** Recálculo otimista das barras de capacidade em `< 100ms` na UI; APIs CRUD `< 300ms` (p95).
- **RNF-03 (Persistência & AWS Aurora):** PostgreSQL 16 com integridade referencial, transações ACID e 100% compatível com **AWS Aurora PostgreSQL**.
- **RNF-04 (Segurança):** Senhas com hash `bcryptjs`, JWT em cookie `HttpOnly` + `SameSite=Lax`, validação Zod e isolamento por `workspaceId`.
- **RNF-05 (Auth OAuth-ready):** Separação `User` ↔ `AuthAccount` pronta para Google/GitHub OAuth na v2.
- **RNF-06 (Acessibilidade):** Contraste WCAG AA (4.5:1) e indicadores que combinam cor + ícone + texto/percentual.
- **RNF-07 (Testabilidade):** Motor de cálculo de domínio coberto por testes unitários automatizados (`Vitest`).
