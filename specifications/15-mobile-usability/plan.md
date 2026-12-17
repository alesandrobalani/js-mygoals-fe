# Plano — 15-mobile-usability

Pedido inicial: cards de resumo ocupavam muito espaço vertical. Ampliado para os demais problemas vistos em telas pequenas.

## Decisões
- **Cards de resumo**: 2 colunas no celular (uma linha por tipo: estimado | efetivado); 3 colunas a partir de `lg`
  (uma coluna por tipo, estimado em cima). Menos padding, valor `text-base` no celular / `text-xl` a partir de `sm`.
- **Grid de transações**: abaixo de 1024px (`COMPACT_QUERY`) vira lista em cartões — título (descrição ou, sem ela, o
  item), valor, vencimento `dd/mm/aaaa` · conta, categoria · item, ícones de tipo/status e ações com área de toque maior.
  A troca é feita por `useMediaQuery` (sem duplicar o conteúdo no DOM). Sem `matchMedia` (jsdom) vale o layout de desktop.
- **Tabela (≥ 1024px)**: larguras fixas nas colunas curtas, títulos sem quebra, texto longo truncado com `title`.
  A coluna "Data" (data da transação) só aparece a partir de 1536px; o vencimento continua sempre visível.
- **Painel de contas** ao lado do grid só a partir de `xl` (1280px); abaixo disso fica embaixo.
- **Cabeçalho do dashboard**: saudação em cima e botões dividindo a largura no celular; texto de boas-vindas oculto abaixo de `sm`.
  Sem nome, mostra "Olá!" em vez de "Olá, !".
- **Menu superior**: no celular, logo + Sair na 1ª linha e abas na 2ª (largura total); nome do usuário só a partir de `sm`.
- **Nome do usuário**: `GET /auth/me` passou a devolver `id`, `email`, `name`, `role`, `updatedAt` (js-mygoals-be,
  `GetMeUseCase`); antes devolvia só o conteúdo do token, sem nome.

## Arquivos
- `src/hooks/useMediaQuery.ts` — hook + `COMPACT_QUERY`.
- `src/components/TransactionsGrid.tsx` / `.view.tsx` — prop `compact`, lista em cartões, tabela ajustada.
- `src/pages/DashboardPage.tsx` / `.view.tsx` — cards, cabeçalho, painel em `xl`.
- `src/components/Layout.view.tsx`, `src/components/MonthNavigator.view.tsx` — menu e espaçamentos.

## Testes
- `useMediaQuery.spec` — sem `matchMedia`, valor atual e mudança, remoção do listener.
- `TransactionsGrid.compact.spec` — lista no lugar da tabela, conteúdo do cartão, editar/remover, selecionar todos,
  troca ao redimensionar; transferência bloqueada, título sem descrição, lista vazia, erro da API.
- `DashboardPage.view.spec` — saudação com e sem nome.
