import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { TransactionsGrid } from '../TransactionsGrid';
import { renderWithProviders } from '../../test/render-helpers';
import { server } from '../../test/mocks/server';
import { paginatedTransactions, transactionsList, transferTransaction } from '../../test/mocks/fixtures';

const BASE = 'http://localhost:3000';
const props = { startDate: '2026-05-01', endDate: '2026-05-31' };

/** Simula a largura da tela: `true` = celular (casa com `(max-width: 1023px)`). */
function mockViewport(mobile: boolean) {
  let matches = mobile;
  const listeners = new Set<() => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() { return matches; },
    media: query,
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  }));
  return {
    resize(toMobile: boolean) {
      matches = toMobile;
      listeners.forEach((l) => l());
    },
  };
}

describe('TransactionsGrid em telas pequenas', () => {
  const onEditTransaction = vi.fn();

  beforeEach(() => {
    localStorage.setItem('accessToken', 'mock-access-token');
    onEditTransaction.mockClear();
  });

  afterEach(() => vi.unstubAllGlobals());

  async function renderMobile() {
    mockViewport(true);
    renderWithProviders(<TransactionsGrid {...props} onEditTransaction={onEditTransaction} />);
    return screen.findByRole('list', { name: 'Lançamentos' });
  }

  describe('happy flow', () => {
    it('mostra uma lista em cartões no lugar da tabela', async () => {
      const list = await renderMobile();

      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(within(list).getAllByRole('listitem')).toHaveLength(transactionsList.length);
    });

    it('cada cartão traz descrição, valor, vencimento formatado, categoria e status', async () => {
      const list = await renderMobile();
      const [first] = within(list).getAllByRole('listitem');

      expect(within(first).getByText('Salário')).toBeInTheDocument();
      expect(within(first).getByText(/5\.000,00/)).toBeInTheDocument();
      expect(within(first).getByText(/05\/04\/2026/)).toBeInTheDocument();
      expect(within(first).getByText(/Renda/)).toBeInTheDocument();
      expect(within(first).getByLabelText('Receita')).toBeInTheDocument();
      expect(within(first).getByLabelText('Efetivado')).toBeInTheDocument();
    });

    it('editar e remover funcionam a partir do cartão', async () => {
      const list = await renderMobile();
      const [first] = within(list).getAllByRole('listitem');

      await userEvent.click(within(first).getByRole('button', { name: 'Editar transação' }));
      expect(onEditTransaction).toHaveBeenCalledWith(expect.objectContaining({ id: transactionsList[0].id }));

      await userEvent.click(within(first).getByRole('button', { name: 'Remover transação' }));
      expect(await screen.findByText(`Deseja remover a transação "${transactionsList[0].description}"?`)).toBeInTheDocument();
    });

    it('"Selecionar todos" seleciona os lançamentos visíveis e mostra a barra de ações', async () => {
      await renderMobile();

      await userEvent.click(screen.getByRole('checkbox', { name: 'Selecionar todos os lançamentos visíveis' }));

      const toolbar = screen.getByRole('toolbar', { name: 'Ações da seleção' });
      expect(within(toolbar).getByText(`${transactionsList.length} selecionados`)).toBeInTheDocument();
    });

    it('troca entre lista e tabela quando a largura da tela muda', async () => {
      const viewport = mockViewport(false);
      renderWithProviders(<TransactionsGrid {...props} onEditTransaction={onEditTransaction} />);
      expect(await screen.findByRole('table')).toBeInTheDocument();

      act(() => viewport.resize(true));
      expect(screen.getByRole('list', { name: 'Lançamentos' })).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });
  });

  describe('bad flow', () => {
    it('lançamento sem descrição usa o nome do item como título', async () => {
      server.use(
        http.get(`${BASE}/transactions/search`, () =>
          HttpResponse.json({
            ...paginatedTransactions,
            data: [{ ...transactionsList[0], description: undefined, transactionItem: { id: 'item-1', name: 'Aluguel', updatedAt: '2026-01-01T00:00:00.000Z' } }],
            total: 1,
          }),
        ),
      );
      const list = await renderMobile();
      const [card] = within(list).getAllByRole('listitem');

      expect(within(card).getAllByText('Aluguel')).toHaveLength(1);
      expect(within(card).queryByText('—')).not.toBeInTheDocument();
    });

    it('transferência: edição desabilitada e seleção bloqueada no cartão', async () => {
      server.use(
        http.get(`${BASE}/transactions/search`, () =>
          HttpResponse.json({ ...paginatedTransactions, data: [transferTransaction], total: 1 }),
        ),
      );
      const list = await renderMobile();
      const [card] = within(list).getAllByRole('listitem');

      expect(within(card).getByRole('button', { name: 'Transferências não podem ser editadas' })).toBeDisabled();
      expect(within(card).getByRole('checkbox')).toBeDisabled();
    });

    it('lista vazia mostra a mensagem de período sem transações', async () => {
      server.use(
        http.get(`${BASE}/transactions/search`, () =>
          HttpResponse.json({ ...paginatedTransactions, data: [], total: 0, totalPages: 0 }),
        ),
      );
      mockViewport(true);
      renderWithProviders(<TransactionsGrid {...props} onEditTransaction={onEditTransaction} />);

      expect(await screen.findByText('Nenhuma transação no período.')).toBeInTheDocument();
      expect(screen.queryByRole('list', { name: 'Lançamentos' })).not.toBeInTheDocument();
    });

    it('erro da API aparece também no layout de celular', async () => {
      server.use(
        http.get(`${BASE}/transactions/search`, () => HttpResponse.json({ message: 'boom' }, { status: 500 })),
      );
      mockViewport(true);
      renderWithProviders(<TransactionsGrid {...props} onEditTransaction={onEditTransaction} />);

      await waitFor(() => expect(screen.getByText(/Erro/)).toBeInTheDocument());
    });
  });
});
