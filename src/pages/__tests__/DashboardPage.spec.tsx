import { describe, it, expect, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { DashboardPage } from '../DashboardPage';
import { renderWithProviders } from '../../test/render-helpers';
import { server } from '../../test/mocks/server';
import { transactionSummary } from '../../test/mocks/fixtures';

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

function getCurrentMonthLabel() {
  const now = new Date();
  return `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
}

function getPrevMonthLabel() {
  const now = new Date();
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return `${MONTH_NAMES[prev.getMonth()]} ${prev.getFullYear()}`;
}

function getNextMonthLabel() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return `${MONTH_NAMES[next.getMonth()]} ${next.getFullYear()}`;
}

describe('DashboardPage', () => {
  beforeEach(() => {
    localStorage.setItem('accessToken', 'mock-access-token');
  });

  describe('happy flow', () => {
    it('renders the card labels', async () => {
      renderWithProviders(<DashboardPage />);

      await waitFor(() => {
        expect(screen.getByText('Despesas estimadas mês')).toBeInTheDocument();
        expect(screen.getByText('Despesas efetivadas mês')).toBeInTheDocument();
        expect(screen.getByText('Receitas estimadas mês')).toBeInTheDocument();
        expect(screen.getByText('Receitas efetivadas mês')).toBeInTheDocument();
        expect(screen.getByText('Saldo estimado total')).toBeInTheDocument();
        expect(screen.getByText('Saldo efetivado total')).toBeInTheDocument();
      });
    });

    it('displays settled income value from backend', async () => {
      renderWithProviders(<DashboardPage />);

      await waitFor(() => {
        expect(
          screen.getByText(new RegExp(transactionSummary.incomeSettled.toLocaleString('pt-BR'))),
        ).toBeInTheDocument();
      });
    });

    it('displays settled expense value from backend', async () => {
      renderWithProviders(<DashboardPage />);

      await waitFor(() => {
        expect(
          screen.getByText(new RegExp(transactionSummary.expenseSettled.toLocaleString('pt-BR'))),
        ).toBeInTheDocument();
      });
    });

    it('displays correct balance (income minus expense)', async () => {
      renderWithProviders(<DashboardPage />);

      const balance = transactionSummary.incomeSettled - transactionSummary.expenseSettled;
      await waitFor(() => {
        expect(
          screen.getByText(new RegExp(balance.toLocaleString('pt-BR'))),
        ).toBeInTheDocument();
      });
    });

    it('shows loading spinner before data arrives', () => {
      renderWithProviders(<DashboardPage />);

      expect(screen.queryByText('Saldo total')).not.toBeInTheDocument();
    });

    it('displays current month label on load', async () => {
      renderWithProviders(<DashboardPage />);

      await waitFor(() => {
        expect(screen.getByText(getCurrentMonthLabel())).toBeInTheDocument();
      });
    });

    it('navigates to previous month when clicking prev button', async () => {
      renderWithProviders(<DashboardPage />);

      await waitFor(() => expect(screen.getByText(getCurrentMonthLabel())).toBeInTheDocument());

      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));

      expect(screen.getByText(getPrevMonthLabel())).toBeInTheDocument();
    });

    it('navigates to next month when clicking next button', async () => {
      renderWithProviders(<DashboardPage />);

      await waitFor(() => expect(screen.getByText(getCurrentMonthLabel())).toBeInTheDocument());

      await userEvent.click(screen.getByRole('button', { name: 'Próximo mês' }));

      expect(screen.getByText(getNextMonthLabel())).toBeInTheDocument();
    });

    it('reloads summary data when month changes', async () => {
      let callCount = 0;
      server.use(
        http.get('http://localhost:3000/transactions/summary', () => {
          callCount++;
          return HttpResponse.json(transactionSummary);
        }),
      );

      renderWithProviders(<DashboardPage />);
      await waitFor(() => expect(screen.getByText(getCurrentMonthLabel())).toBeInTheDocument());
      const initialCallCount = callCount;

      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));

      await waitFor(() => expect(callCount).toBeGreaterThan(initialCallCount));
    });
  });

  describe('bad flow', () => {
    it('shows error message when backend returns unexpected error', async () => {
      server.use(
        http.get('http://localhost:3000/transactions/summary', () =>
          HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 }),
        ),
      );

      renderWithProviders(<DashboardPage />);

      await waitFor(() =>
        expect(
          screen.getByText('Erro ao carregar resumo financeiro.'),
        ).toBeInTheDocument(),
      );
    });

    it('still renders card labels and zeroed values on error', async () => {
      server.use(
        http.get('http://localhost:3000/transactions/summary', () =>
          HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 }),
        ),
      );

      renderWithProviders(<DashboardPage />);

      await waitFor(() => {
        expect(screen.getByText('Saldo efetivado total')).toBeInTheDocument();
        expect(screen.getAllByText(/0,00/).length).toBeGreaterThan(0);
      });
    });
  });

  describe('copy transactions', () => {
    it('keeps the success notice visible while the summary reloads after a copy', async () => {
      let summaryCalls = 0;
      server.use(
        http.get('http://localhost:3000/transactions/summary', () => {
          summaryCalls++;
          return HttpResponse.json(transactionSummary);
        }),
      );
      renderWithProviders(<DashboardPage />);
      await waitFor(() => expect(screen.getByText('Salário')).toBeInTheDocument());

      await userEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Supermercado' }));
      await userEvent.click(screen.getByRole('button', { name: 'Copiar para competências futuras' }));
      await userEvent.click(screen.getByRole('button', { name: 'Adicionar mês' }));
      const confirm = await screen.findByRole('button', { name: 'Criar 1 lançamento' });
      await waitFor(() => expect(confirm).toBeEnabled());
      await userEvent.click(confirm);

      expect(await screen.findByRole('status')).toHaveTextContent('1 lançamento criado');
      await waitFor(() => expect(summaryCalls).toBe(2));
      // a página não foi trocada pelo spinner: o aviso continua lá após a recarga
      expect(screen.getByRole('status')).toHaveTextContent('1 lançamento criado');
    });
  });

  describe('transfer', () => {
    it('opens the transfer modal and reloads the summary after a transfer', async () => {
      let summaryCalls = 0;
      server.use(
        http.get('http://localhost:3000/transactions/summary', () => {
          summaryCalls += 1;
          return HttpResponse.json(transactionSummary);
        }),
      );
      renderWithProviders(<DashboardPage />);

      await userEvent.click(await screen.findByRole('button', { name: /Transferência/ }));
      const dialog = await screen.findByRole('dialog', { name: 'Transferência entre contas' });
      expect(dialog).toBeInTheDocument();

      await waitFor(() => expect(screen.getByLabelText(/Conta de origem/)).toBeEnabled());
      await userEvent.type(screen.getByLabelText(/Valor/), '100');
      await userEvent.selectOptions(screen.getByLabelText(/Conta de origem/), 'acc-1');
      await userEvent.selectOptions(screen.getByLabelText(/Conta de destino/), 'acc-2');
      await userEvent.selectOptions(screen.getByLabelText(/Item/), 'item-1');
      const callsBefore = summaryCalls;
      await userEvent.click(screen.getByRole('button', { name: 'Transferir' }));

      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Transferência entre contas' })).not.toBeInTheDocument());
      await waitFor(() => expect(summaryCalls).toBeGreaterThan(callsBefore));
    });
  });
});
