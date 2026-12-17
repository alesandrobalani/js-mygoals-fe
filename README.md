# js-mygoals-fe

Frontend do sistema de controle financeiro familiar **MyGoals**.

## Tecnologias

- **React** + TypeScript (Vite)
- **Tailwind CSS** — design clean e responsivo
- **React Router v7** — navegação SPA
- **Axios** — comunicação com a API (`js-mygoals-be`)

## Funcionalidades implementadas

- Autenticação de usuário (login / logout / refresh token automático)
- Gestão de usuários: listagem e criação (apenas Admin)
- Rotas protegidas por JWT
- Layout responsivo para Web desktop e Mobile Android: em celulares e tablets (< 1024px) o grid de transações vira uma lista em cartões, os cards de resumo ficam em 2 colunas compactas e o menu superior ocupa duas linhas; o painel de contas fica ao lado do grid a partir de 1280px e a coluna "Data" da tabela só aparece a partir de 1536px
- **Dashboard de Transações** (`/dashboard`): cards de saldo, receitas e despesas com navegação por mês (anterior/próximo e seleção direta de mês/ano)
- Grid de transações do mês selecionado com paginação (20 / 50 / 100 registros por página)
- Painel de contas ao lado do grid de transações: nome da conta e saldos efetivado/estimado até a data fim do mês selecionado, ordenado pela maior quantidade de transações no período e ocultando contas sem valores efetivado e estimado
- Criação e edição de transações via modal no dashboard (com atualização automática do grid e resumo)
- Remoção de transação com confirmação (atualiza grid e resumo após exclusão)
- Criação rápida de categoria, conta e item inline no modal de transação
- **Transferência entre contas**: botão "⇄ Transferência" no dashboard abre um modal com conta de origem e destino (devem ser diferentes), valor, data (padrão: hoje), categoria de transferência (pré-selecionada), item (sugerido quando o nome contém "transfer", com criação rápida), descrição e efetivação (padrão: efetivado). Gera uma despesa na origem e uma receita no destino, gravadas juntas. No grid, lançamentos de transferência não podem ser editados e a exclusão de um lado remove o par, com aviso na confirmação
- **Cópia de lançamentos para competências futuras**: seleção de lançamentos no grid (checkbox por linha e "selecionar todos" das linhas visíveis, mantida entre páginas), escolha livre de até 24 meses posteriores ao exibido, prévia por mês antes de confirmar e criação das cópias como não efetivadas. Vencimento e data são levados ao mesmo dia no mês de destino (ajustados ao fim do mês quando necessário); lançamentos idênticos já existentes são ignorados e transferências não podem ser copiadas

## Pré-requisitos

- Node.js 22+ **ou** Docker
- Backend `js-mygoals-be` em execução em `http://localhost:3000`

## Configuração

Copie o arquivo de variáveis de ambiente:

```bash
cp .env.example .env
```

Edite `.env` conforme necessário:

```
VITE_API_URL=http://localhost:3000
```

## Como rodar (local)

```bash
npm install
npm run dev
```

Acesse: [http://localhost:5173](http://localhost:5173)

## Como rodar com Docker

Construa a imagem passando a URL do backend como argumento de build:

```bash
docker build --build-arg VITE_API_URL=http://localhost:3000 -t js-mygoals-fe .
```

Execute o container:

```bash
docker run -p 8080:80 js-mygoals-fe
```

Acesse: [http://localhost:8080](http://localhost:8080)

> **Nota:** `VITE_API_URL` é incorporada em tempo de build pelo Vite. Sempre informe o valor correto no `--build-arg` ao gerar a imagem para produção.

## Build para produção (local)

```bash
npm run build
npm run preview
```

## Estrutura de pastas

```
src/
  contexts/     # AuthContext/AuthProvider + useAuth (estado de autenticação global)
  hooks/        # useAsync (carregamento de dados com loading/erro)
  components/   # Layout, ProtectedRoute, TransactionsGrid, AccountsPanel, MonthNavigator
  pages/        # LoginPage, DashboardPage, UsersPage, CreateUserPage
  services/     # api.ts (axios), auth.service.ts, users.service.ts, transactions.service.ts, accounts.service.ts
  utils/        # date.ts (getMonthRange), format.ts (formatCurrency), strategic-tree.ts (árvore da visão estratégica)
  types/        # Tipagens compartilhadas
```

## Navegação por mês

O Dashboard de Transações abre no mês corrente automaticamente. Para trocar a competência:

- **`←` / `→`** — navega um mês para trás ou para frente
- **Clique no rótulo do mês** (ex.: "Maio 2026") — abre um seletor nativo de mês/ano para ir direto a qualquer período

Ao mudar o mês, os cards de resumo, a grade de transações e o painel de contas ao lado são atualizados. O painel de contas usa a data fim do mês selecionado como referência para os saldos efetivado e estimado, e a quantidade de transações no período (intervalo do mês) para ordenar as contas.
