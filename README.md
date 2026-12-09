# Agile Scrum App

Web app para acompanhamento de cerimônias de Scrum, com foco em **Sprint Planning orientada à capacidade real** (Baseline Pontos × Horas, Coeficientes de Foco e barras de carga total e individual por membro), além de **Backlog**, **Daily Scrum**, **Sprint Review** e **Retrospectiva**.

## Arquitetura (Dois Projetos Separados — MVC)

```text
agile-scrum-app/
├── docker-compose.yml        # PostgreSQL 16 + Backend API (Docker Compose)
├── docs/
│   ├── PRD.md                # Requisitos Funcionais, Regras de Negócio e RNFs
│   ├── USER_STORIES.md       # Histórias de Usuário e Critérios de Aceitação
│   ├── ROADMAP_REFINEMENTS.md # Próximos refinamentos e evoluções pós-MVP (v1.1 e v2+)
│   └── planning/             # Cópias dos planos de arquitetura, épicos e walkthrough gerados com Gemini
├── backend/                  # API REST — Node.js + TypeScript + Express + Prisma (MVC)
│   ├── prisma/               # Schema relacional e migrations SQL
│   └── src/
│       ├── config/           # Env e instância Prisma
│       ├── models/           # Regras de domínio, cálculos de capacidade e repositórios
│       ├── controllers/      # Orquestração HTTP
│       ├── views/            # Serializers / DTOs JSON de resposta
│       ├── routes/           # Rotas REST (/api/v1/*)
│       └── middlewares/      # Auth JWT (HttpOnly), validação e tratamento de erros
└── frontend/                 # Web App — React + TypeScript + Vite + Tailwind CSS (MVC)
    └── src/
        ├── models/           # Tipos de domínio, API client e cálculos otimistas
        ├── controllers/      # Custom hooks de controle de tela e estado
        └── views/            # Layouts, componentes de apresentação e páginas
```

## Pré-requisitos
- Node.js 20+ (testado em v26) — necessário para rodar o Frontend localmente
- npm 10+
- Docker Desktop (para subir PostgreSQL 16 + Backend)

## Como executar localmente

### 1. Subir o Banco de Dados e o Backend (Docker Compose)
```bash
docker compose up -d --build
```
- O `postgres` sobe na porta `5433` (com healthcheck e persistência em volume `postgres_data`).
- O `backend` aguarda o banco ficar saudável, gera o Prisma Client, aplica as migrations automaticamente (`prisma migrate deploy`) e inicia em modo desenvolvimento com hot-reload em `http://localhost:3333` (healthcheck: `GET /api/v1/health`).
- Opcionalmente, copie `.env.example` para `.env` na raiz para personalizar portas, credenciais ou `JWT_SECRET`.

> Para criar novas migrations Prisma com o backend rodando no Docker:
> ```bash
> docker compose exec backend npx prisma migrate dev --name nome_da_migration
> ```

### 2. Configurar e iniciar o Frontend (separado, fora do Docker)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
O web app ficará disponível em `http://localhost:5173` apontando para `http://localhost:3333/api/v1`.

## Testes e Build
```bash
# Backend
cd backend && npm test && npm run build

# Frontend
cd frontend && npm test && npm run build
```

## Preparação para AWS Aurora PostgreSQL
O schema Prisma (`backend/prisma/schema.prisma`) foi projetado com 100% de compatibilidade com **AWS Aurora PostgreSQL 16.x**:
- Uso exclusivo de tipos padrão PostgreSQL (`UUID`, `DECIMAL`, `TIMESTAMP`, `ENUM`) sem extensões proprietárias.
- Para apontar para Aurora PostgreSQL ou RDS Proxy em produção, basta configurar `DATABASE_URL` com SSL obrigatório:
  ```env
  DATABASE_URL="postgresql://<user>:<password>@<cluster-endpoint>.rds.amazonaws.com:5432/agile_scrum_db?sslmode=require&connection_limit=10"
  ```
- As migrations em produção devem ser aplicadas via `npx prisma migrate deploy`.
