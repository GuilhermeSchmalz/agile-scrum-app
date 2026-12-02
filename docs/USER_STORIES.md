# Histórias de Usuário — Agile Scrum App (MVP)

## Épico 1: Acesso, Workspace e Baseline de Esforço

### US-01 — Cadastro e Login com E-mail e Senha
> **Como** Scrum Master,  
> **quero** criar minha conta com e-mail e senha e configurar o workspace do meu time,  
> **para** manter os dados das cerimônias protegidos e organizados.

- **RFs:** RF-01, RF-02
- **Critérios de Aceitação:**
  - [ ] Consigo cadastrar conta com nome, e-mail único e senha forte (mín. 8 caracteres).
  - [ ] Login retorna sessão autenticada válida via cookie `HttpOnly`; credenciais inválidas exibem mensagem genérica segura.
  - [ ] No primeiro acesso, um Workspace é criado com valores padrão de baseline e foco já inicializados.

### US-02 — Configuração de Baseline (Pontos × Horas) e Coeficiente de Foco
> **Como** Scrum Master,  
> **quero** configurar a relação entre pontos de esforço e horas trabalhadas, além do coeficiente de foco padrão do time,  
> **para** calcular a capacidade das sprints de forma realista e consistente.

- **RFs:** RF-03, RF-04, RN-01, RN-02
- **Critérios de Aceitação:**
  - [ ] Consigo configurar dias úteis padrão da sprint, horas/dia padrão, coeficiente de foco padrão (`10%` a `100%`) e horas por ponto (`hoursPerStoryPoint`).
  - [ ] Consigo editar a tabela de equivalência por pontuação (ex.: `1, 2, 3, 5, 8, 13` pontos → horas estimadas).
  - [ ] Alterações passam a valer para novas sprints e sprints em `PLANNING`, sem alterar snapshots de sprints `ACTIVE` ou `COMPLETED`.

---

## Épico 2: Membros e Capacidade da Sprint

### US-03 — Cadastro de Membros com Fator de Foco Individual
> **Como** Scrum Master,  
> **quero** cadastrar os membros do time com papel, jornada diária e coeficiente de foco individual,  
> **para** refletir diferenças reais de alocação entre membros.

- **RFs:** RF-05, RN-03
- **Critérios de Aceitação:**
  - [ ] Consigo criar/editar membro com nome, papel, horas/dia padrão e coeficiente de foco (opcional — herda do workspace se em branco).
  - [ ] A tela exibe uma prévia da capacidade padrão calculada daquele membro (horas focadas e pontos/sprint).
  - [ ] Consigo inativar um membro sem perder seu histórico em sprints passadas.

### US-04 — Ajuste de Disponibilidade e Capacidade na Sprint
> **Como** Scrum Master,  
> **quero** ajustar dias disponíveis e fator de foco de cada membro em uma sprint específica,  
> **para** descontar férias, feriados ou alocações parciais antes de iniciar a Planning.

- **RFs:** RF-06, RF-07, RN-01
- **Critérios de Aceitação:**
  - [ ] Ao criar uma sprint, membros ativos são pré-alocados com os dias úteis da sprint e seu fator de foco padrão.
  - [ ] Consigo ajustar dias disponíveis, fator de foco daquela sprint, remover o membro da sprint ou informar override manual de pontos.
  - [ ] A tela recalcula imediatamente por membro e no total: **Horas Brutas**, **Horas Focadas** e **Capacidade em Pontos**.

---

## Épico 3: Gestão de Sprints e Backlog

### US-05 — Criação e Histórico de Sprints
> **Como** Product Owner ou Scrum Master,  
> **quero** criar sprints com período, dias úteis e Sprint Goal, e consultar sprints concluídas,  
> **para** organizar os ciclos de entrega do time.

- **RFs:** RF-08, RF-09, RF-10
- **Critérios de Aceitação:**
  - [ ] Consigo criar sprint (`PLANNING`) com nome, data início/fim (`fim > início`), dias úteis e Sprint Goal.
  - [ ] O sistema impede iniciar uma segunda sprint se já existir uma sprint com status `ACTIVE`.
  - [ ] A listagem de sprints exibe histórico completo com capacidade, planejado e entregue.

### US-06 — Gestão de Tasks no Backlog com Esforço e Equivalência em Horas
> **Como** Product Owner,  
> **quero** cadastrar, editar, priorizar e excluir tasks no backlog com esforço em pontos,  
> **para** preparar os itens para a Sprint Planning.

- **RFs:** RF-11, RF-12, RF-13, RN-02
- **Critérios de Aceitação:**
  - [ ] Consigo criar, editar, reordenar e excluir tasks no backlog.
  - [ ] Ao selecionar os pontos (inline via presets da baseline ou valor livre), as horas equivalentes são calculadas automaticamente pela baseline.
  - [ ] Tasks sem pontos exibem badge "Sem estimativa"; consigo filtrar o backlog por texto ou por itens sem estimativa.

---

## Épico 4: Cerimônia de Sprint Planning

### US-07 — Movimentação Backlog ↔ Sprint na Planning
> **Como** facilitador da Planning,  
> **quero** mover tasks entre Backlog e Sprint lado a lado,  
> **para** compor o escopo da sprint durante a reunião.

- **RFs:** RF-14
- **Critérios de Aceitação:**
  - [ ] Tela split-view exibe Backlog à esquerda e Sprint em planejamento à direita.
  - [ ] Consigo mover tasks via drag-and-drop ou botão rápido (`+` / `−`), com persistência automática.

### US-08 — Painel de Capacidade Total e Barra de Carga Individual por Membro
> **Como** time Scrum,  
> **quero** acompanhar em tempo real a barra de capacidade total da sprint e a barra de carga individual de cada membro,  
> **para** equilibrar o trabalho e evitar gargalos ou sobrecarga individual.

- **RFs:** RF-15, RF-16, RN-04
- **Critérios de Aceitação:**
  - [ ] Cabeçalho exibe barra consolidada: Pontos Comprometidos / Capacidade Total (e equivalente em Horas / Horas Focadas), com estado visual de alerta acima de 100%.
  - [ ] Painel de membros exibe uma **barra de progresso individual por membro** (`atribuídos / capacidade individual` em pontos, horas e percentual).
  - [ ] Alterar o responsável ou os pontos de uma task atualiza instantaneamente a barra individual e a barra total.
  - [ ] Tasks na sprint sem responsável atribuído aparecem em um indicador "Sem responsável (X pts)".

### US-09 — Fechamento da Planning e Início da Sprint (Snapshot)
> **Como** Scrum Master,  
> **quero** revisar o Sprint Goal e iniciar oficialmente a sprint,  
> **para** congelar o compromisso inicial e começar a execução.

- **RFs:** RF-17, RN-04, RN-05
- **Critérios de Aceitação:**
  - [ ] Consigo editar o Sprint Goal diretamente na tela de Planning.
  - [ ] Ao clicar em "Iniciar Sprint", o sistema alerta (sem bloquear) se houver sobrecarga total/individual ou tasks sem estimativa/responsável.
  - [ ] Ao confirmar, a sprint muda para `ACTIVE` e grava snapshot imutável de capacidade inicial e pontos planejados.

---

## Épico 5: Daily Scrum, Sprint Review e Retrospectiva

### US-10 — Quadro da Daily Scrum, Impedimentos e Timer
> **Como** Scrum Master e membro do time,  
> **quero** acompanhar tasks da sprint ativa por status ou por membro, registrar impedimentos e usar um timer de 15 min,  
> **para** manter a Daily objetiva e destravar bloqueios rapidamente.

- **RFs:** RF-18, RF-19
- **Critérios de Aceitação:**
  - [ ] Alterno entre visão **Por Status** e **Por Membro** e atualizo status das tasks em 1 ação.
  - [ ] Cadastro e resolvo impedimentos vinculados opcionalmente a task/membro.
  - [ ] Cronômetro regressivo de 15 min pode ser iniciado, pausado e resetado.

### US-11 — Sprint Review e Carry-over no Encerramento
> **Como** Product Owner e Scrum Master,  
> **quero** visualizar o comparativo Planejado vs. Entregue e encerrar a sprint escolhendo o destino das pendências,  
> **para** fechar o ciclo com métricas claras e sem perder tasks inacabadas.

- **RFs:** RF-20, RF-21, RN-05, RN-06
- **Critérios de Aceitação:**
  - [ ] Tela de Review compara Capacidade Inicial, Pontos Planejados (snapshot) e Pontos Entregues (`DONE`), exibindo taxa de entrega (%).
  - [ ] Ao encerrar a sprint, se houver tasks não concluídas, escolho movê-las para o **Backlog** ou para a **próxima Sprint em planejamento**.
  - [ ] A operação é atômica: fecha a sprint, grava Velocity final e move pendências.

### US-12 — Quadro de Retrospectiva com Ações Contínuas
> **Como** time Scrum,  
> **quero** registrar aprendizados e itens de ação da Retrospectiva e revisar pendências da sprint anterior,  
> **para** garantir melhoria contínua entre ciclos.

- **RFs:** RF-22
- **Critérios de Aceitação:**
  - [ ] Quadro por sprint com colunas *O que foi bem*, *O que pode melhorar* e *Itens de ação*.
  - [ ] Itens de ação possuem checkbox de conclusão e responsável opcional.
  - [ ] Ações não concluídas da sprint anterior aparecem em destaque na retrospectiva da sprint atual.
