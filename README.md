# 🖨️ GraficaPro Manager

Sistema completo de gestão para gráfica — pedidos, clientes, produção, financeiro, estoque e relatórios.

---

## ✅ Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 18 + Vite + Zustand |
| Backend | Node.js + Express.js |
| Banco | PostgreSQL + Prisma ORM |
| Auth | JWT + bcryptjs |
| Upload | Multer |
| PDF | PDFKit |
| Gráficos | Recharts |

---

## 📦 Pré-requisitos

- **Node.js** ≥ 18
- **PostgreSQL** ≥ 14 (local ou online)
- **npm** ≥ 9

---

## 🚀 Instalação e Execução Local

### 1. Clone / extraia o projeto

```bash
cd graficapro
```

---

### 2. Configure o Backend

```bash
cd backend
npm install
```

Copie e edite o `.env`:

```bash
cp .env.example .env
```

Edite o `.env`:

```env
DATABASE_URL="postgresql://SEU_USER:SUA_SENHA@localhost:5432/graficapro"
JWT_SECRET="mude-para-uma-chave-super-secreta-aleatoria"
JWT_EXPIRES_IN="7d"
PORT=3001
NODE_ENV=development
FRONTEND_URL="http://localhost:5173"
```

---

### 3. Configure o Banco de Dados

```bash
# Gera o cliente Prisma
npm run db:generate

# Cria as tabelas (migrate dev)
npm run db:migrate

# Popula com dados iniciais
npm run db:seed
```

> **Alternativa rápida** (sem migrations): `npm run db:push && npm run db:seed`

---

### 4. Configure o Frontend

```bash
cd ../frontend
npm install
cp .env.example .env
```

O `.env` padrão aponta para `http://localhost:3001` via proxy Vite — não precisa alterar para desenvolvimento local.

---

### 5. Rode o projeto

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Acesse: **http://localhost:5173**

---

## 🔑 Credenciais de Acesso (Seed)

| Usuário | Email | Senha | Perfil |
|---------|-------|-------|--------|
| Admin | admin@graficapro.com | admin123 | Administrador |
| Atendente | atendente@graficapro.com | admin123 | Atendente |
| Designer | designer@graficapro.com | admin123 | Designer |
| Produção | producao@graficapro.com | admin123 | Produção |
| Financeiro | financeiro@graficapro.com | admin123 | Financeiro |

---

## 🗂️ Estrutura do Projeto

```
graficapro/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Schema completo do banco
│   ├── src/
│   │   ├── controllers/           # Lógica de negócio
│   │   │   ├── auth.controller.js
│   │   │   ├── client.controller.js
│   │   │   ├── order.controller.js
│   │   │   ├── product.controller.js
│   │   │   ├── production.controller.js
│   │   │   ├── payment.controller.js
│   │   │   ├── expense.controller.js
│   │   │   ├── inventory.controller.js
│   │   │   ├── report.controller.js
│   │   │   ├── dashboard.controller.js
│   │   │   ├── user.controller.js
│   │   │   └── notification.controller.js
│   │   ├── routes/                # Rotas REST
│   │   ├── middlewares/           # Auth, upload
│   │   ├── services/              # PDF generation
│   │   ├── utils/                 # Prisma client
│   │   ├── prisma/
│   │   │   └── seed.js            # Dados iniciais
│   │   └── server.js              # Entry point
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── layout/            # Sidebar, Topbar, AppLayout
    │   │   └── common/            # Modal, Pagination, badges, utils
    │   ├── pages/                 # Uma página por módulo
    │   │   ├── LoginPage.jsx
    │   │   ├── DashboardPage.jsx
    │   │   ├── ClientsPage.jsx
    │   │   ├── OrdersPage.jsx
    │   │   ├── OrderDetailPage.jsx
    │   │   ├── ProductionPage.jsx
    │   │   ├── FinancePage.jsx
    │   │   ├── InventoryPage.jsx
    │   │   ├── ReportsPage.jsx
    │   │   ├── ProductsPage.jsx
    │   │   ├── UsersPage.jsx
    │   │   └── ProfilePage.jsx
    │   ├── services/
    │   │   └── api.js             # Axios com interceptors
    │   ├── store/
    │   │   └── authStore.js       # Zustand auth state
    │   ├── styles/
    │   │   └── global.css         # Design system completo
    │   ├── App.jsx                # Rotas protegidas
    │   └── main.jsx
    ├── .env.example
    ├── vite.config.js
    └── package.json
```

---

## 🌐 API — Endpoints

### Autenticação
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Dados do usuário logado |
| PUT | /api/auth/change-password | Alterar senha |

### Clientes
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/clients | Listar (paginado, filtros) |
| GET | /api/clients/:id | Detalhes + histórico |
| POST | /api/clients | Criar |
| PUT | /api/clients/:id | Atualizar |
| DELETE | /api/clients/:id | Desativar |

### Pedidos
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/orders | Listar com filtros |
| GET | /api/orders/overdue | Pedidos atrasados |
| GET | /api/orders/:id | Detalhes completos |
| POST | /api/orders | Criar pedido |
| PUT | /api/orders/:id | Atualizar |
| PATCH | /api/orders/:id/status | Atualizar status |
| POST | /api/orders/:id/upload | Upload de arte |
| GET | /api/orders/:id/pdf | Gerar PDF |

### Produção
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/production/queue | Fila de produção |
| GET | /api/production/stats | Estatísticas por etapa |
| PUT | /api/production/:id | Atualizar job |

### Financeiro
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/payments | Listar pagamentos |
| POST | /api/payments | Registrar pagamento |
| GET | /api/expenses | Listar despesas |
| POST | /api/expenses | Registrar despesa |
| PUT | /api/expenses/:id | Atualizar |
| DELETE | /api/expenses/:id | Remover |

### Estoque
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/inventory | Listar itens |
| POST | /api/inventory | Criar item |
| PUT | /api/inventory/:id | Atualizar |
| POST | /api/inventory/:id/movement | Entrada/saída |
| DELETE | /api/inventory/:id | Remover |

### Relatórios
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/reports/summary | Resumo mensal |
| GET | /api/reports/overdue | Pedidos atrasados |

### Dashboard
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/dashboard/metrics | Todas as métricas |

---

## 🚀 Deploy em Produção

### Backend — Railway ou Render

1. Crie um projeto no [Railway](https://railway.app) ou [Render](https://render.com)
2. Conecte seu repositório
3. Configure as variáveis de ambiente:
   ```
   DATABASE_URL=postgresql://...
   JWT_SECRET=sua-chave-super-secreta
   NODE_ENV=production
   FRONTEND_URL=https://seu-frontend.vercel.app
   PORT=3001
   ```
4. Build command: `npm install && npm run build`
5. Start command: `npm start`

### Banco — Neon ou Railway PostgreSQL

Use o [Neon](https://neon.tech) (gratuito) ou o PostgreSQL do Railway.

Após criar o banco:
```bash
DATABASE_URL="sua-connection-string-do-neon"
npx prisma db push
npx prisma db seed
```

### Frontend — Vercel

1. Importe o repositório no [Vercel](https://vercel.com)
2. Root directory: `frontend`
3. Build command: `npm run build`
4. Output directory: `dist`
5. Environment variables:
   ```
   VITE_API_URL=https://seu-backend.railway.app
   ```

---

## 📝 Scripts disponíveis

### Backend
```bash
npm run dev          # Desenvolvimento com nodemon
npm start            # Produção
npm run db:generate  # Gera cliente Prisma
npm run db:migrate   # Migrations
npm run db:push      # Push schema sem migration
npm run db:studio    # Abre Prisma Studio (visual)
npm run db:seed      # Seed de dados iniciais
```

### Frontend
```bash
npm run dev      # Servidor de desenvolvimento
npm run build    # Build para produção
npm run preview  # Preview do build
```

---

## 🔧 Solução de Problemas

**Erro de conexão com banco:**
```bash
# Verifique se o PostgreSQL está rodando
pg_ctl status
# Verifique a DATABASE_URL no .env
```

**Erro de CORS:**
- Certifique-se que `FRONTEND_URL` no `.env` do backend bate com a URL do frontend

**Tabelas não criadas:**
```bash
cd backend
npx prisma db push
npm run db:seed
```

**Upload não funciona:**
- A pasta `backend/src/uploads` é criada automaticamente
- Verifique permissões de escrita

---

## 🎯 Funcionalidades Implementadas

- [x] Autenticação JWT com perfis (admin, atendente, designer, produção, financeiro)
- [x] Dashboard com métricas em tempo real e gráficos Recharts
- [x] CRUD completo de Clientes com histórico de pedidos
- [x] CRUD completo de Produtos/Serviços com categorias
- [x] Módulo de Pedidos com itens, medidas, material, acabamento
- [x] Upload de arte em pedidos (PDF, AI, PSD, imagens)
- [x] Geração de PDF (orçamento/recibo/fatura) com PDFKit
- [x] Módulo de Produção com fila, etapas, prioridade e responsável
- [x] Módulo Financeiro (receitas, despesas, lucro estimado)
- [x] Controle de Estoque com entrada/saída e alertas de mínimo
- [x] Relatórios mensais (financeiro, produtos mais vendidos, top clientes, atrasados)
- [x] Sistema de notificações em tempo real
- [x] Pedidos atrasados com alerta visual e link WhatsApp
- [x] Interface responsiva (desktop e mobile)
- [x] Tema dark sidebar + light content moderno

---

## 📄 Licença

MIT © GraficaPro Manager 2024
