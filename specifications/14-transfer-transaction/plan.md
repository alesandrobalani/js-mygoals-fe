# Plano — 14-transfer-transaction

Contrato: `POST /transactions/transfer` (js-mygoals-be, spec 08-transfer-transaction)
- body `{ debitAccountId, creditAccountId, categoryId, transactionItemId, amount, transactionDate: 'YYYY-MM-DD', description?, dueDate?, settled? }`
- 201 `{ debit: Transaction, credit: Transaction }`, ambos com o mesmo `transferId`
- 400 validação (origem = destino, categoria sem `isTransfer`, recurso inexistente) · 500 nada é gravado
- `DELETE /transactions/:id` em um lado remove o par; `PUT` em transferência ⇒ 400

## Decisões
- Botão "⇄ Transferência" ao lado de "+ Nova Transação" no dashboard; modal próprio (não reaproveita o de transação).
- Padrões do formulário: data = hoje (data local, `toISODate`), efetivado marcado, primeira categoria com `isTransfer`
  pré-selecionada, item sugerido quando o nome contém "transfer" (sem diferenciar maiúsculas e acentos).
- `dueDate` não é enviado: o backend usa a data da transação.
- Origem = destino bloqueia o envio com mensagem no campo de destino.
- Sem categoria de transferência cadastrada: aviso no modal e envio bloqueado.
- Grid: editar fica desabilitado em lançamentos com `transferId` (com tooltip); a confirmação de exclusão avisa que os dois
  lançamentos serão removidos.
- Após criar, o dashboard recarrega grid, resumo e painel de contas (`refreshKey`).

## Arquivos
- `src/types/index.ts` — `transferId?` em `Transaction`; `CreateTransferPayload`, `TransferResult`.
- `src/services/transactions.service.ts` — `transfer(payload)`.
- `src/utils/date.ts` — `toISODate(date)`.
- `src/components/CreateTransferModal.tsx` / `.view.tsx` — formulário, validação, criação rápida de item.
- `src/components/TransactionsGrid.tsx` / `.view.tsx` — edição bloqueada e mensagem de exclusão do par.
- `src/pages/DashboardPage.tsx` / `.view.tsx` — botão e abertura do modal.
- `src/test/mocks/handlers.ts` / `fixtures.ts` — endpoint de transferência e categoria "Transferência".

## Testes
- `CreateTransferModal.spec` — campos e padrões, só categorias de transferência, sugestão de item, envio e payload,
  descrição vazia omitida, settled=false, criação rápida de item, cancelar; origem = destino, valor inválido, sem item,
  sem categoria de transferência, erro ao carregar opções, erro 500 no envio.
- `TransactionsGrid.spec` — edição desabilitada e mensagem de exclusão do par.
- `DashboardPage.spec` — botão abre o modal.
- `transactions.service.spec` — `transfer()`.

## Documentação
- README: "Funcionalidades implementadas".
