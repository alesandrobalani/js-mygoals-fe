import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { CreateTransferModal } from '../CreateTransferModal';
import { renderWithProviders } from '../../test/render-helpers';
import { server } from '../../test/mocks/server';
import {
  accountsList,
  buildTransferResult,
  categoriesList,
  createdTransactionItem,
  transactionItemsList,
  transferCategories,
} from '../../test/mocks/fixtures';
import type { CreateTransferPayload } from '../../types';

const BASE = 'http://localhost:3000';

describe('CreateTransferModal', () => {
  const onClose = vi.fn();
  const onSuccess = vi.fn();

  beforeEach(() => {
    localStorage.setItem('accessToken', 'mock-access-token');
    onClose.mockClear();
    onSuccess.mockClear();
  });

  function renderModal() {
    return renderWithProviders(<CreateTransferModal onClose={onClose} onSuccess={onSuccess} />);
  }

  async function waitForOptions() {
    await waitFor(() =>
      expect(screen.getByLabelText(/Conta de origem/)).not.toBeDisabled(),
    );
  }

  /** Preenche o formulário com uma transferência válida (Conta Corrente → Poupança). */
  async function fillValidForm() {
    await waitForOptions();
    await userEvent.type(screen.getByLabelText(/Valor/), '250');
    await userEvent.selectOptions(screen.getByLabelText(/Conta de origem/), accountsList[0].id);
    await userEvent.selectOptions(screen.getByLabelText(/Conta de destino/), accountsList[1].id);
    await userEvent.selectOptions(screen.getByLabelText(/^Item/), transactionItemsList[0].id);
  }

  /** Captura o corpo enviado a `POST /transactions/transfer`. */
  function captureTransfer(): { body?: CreateTransferPayload } {
    const captured: { body?: CreateTransferPayload } = {};
    server.use(
      http.post(`${BASE}/transactions/transfer`, async ({ request }) => {
        captured.body = (await request.json()) as CreateTransferPayload;
        return HttpResponse.json(buildTransferResult(captured.body), { status: 201 });
      }),
    );
    return captured;
  }

  describe('happy flow', () => {
    it('renders all form fields', async () => {
      renderModal();

      expect(screen.getByText('Transferência entre contas')).toBeInTheDocument();
      expect(screen.getByLabelText(/Valor/)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Data/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Conta de origem/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Conta de destino/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Categoria/)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Item/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Descrição/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Efetivado/)).toBeInTheDocument();
    });

    it('defaults: date is today, settled checked, submit disabled', async () => {
      renderModal();
      await waitForOptions();

      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      expect(screen.getByLabelText(/^Data/)).toHaveValue(today);
      expect(screen.getByLabelText(/Efetivado/)).toBeChecked();
      expect(screen.getByRole('button', { name: /Transferir/ })).toBeDisabled();
    });

    it('lists only transfer categories and preselects the first one', async () => {
      renderModal();
      await waitForOptions();

      const category = screen.getByLabelText(/Categoria/);
      expect(category).toHaveValue(transferCategories[0].id);
      for (const c of categoriesList.filter((c) => !c.isTransfer)) {
        expect(screen.queryByRole('option', { name: c.name })).not.toBeInTheDocument();
      }
    });

    it('suggests an item whose name contains "transfer" (ignoring case and accents)', async () => {
      server.use(
        http.get(`${BASE}/transaction-items`, () =>
          HttpResponse.json([
            ...transactionItemsList,
            { id: 'item-transf', name: 'TRANSFERÊNCIA interna', updatedAt: '2026-01-01T00:00:00.000Z' },
          ]),
        ),
      );
      renderModal();
      await waitForOptions();

      expect(screen.getByLabelText(/^Item/)).toHaveValue('item-transf');
    });

    it('sends the transfer and calls onSuccess and onClose', async () => {
      const captured = captureTransfer();
      renderModal();
      await fillValidForm();
      await userEvent.type(screen.getByLabelText(/Descrição/), '  Reserva  ');

      await userEvent.click(screen.getByRole('button', { name: /Transferir/ }));

      await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
      expect(onClose).toHaveBeenCalledOnce();
      expect(captured.body).toMatchObject({
        debitAccountId: accountsList[0].id,
        creditAccountId: accountsList[1].id,
        categoryId: transferCategories[0].id,
        transactionItemId: transactionItemsList[0].id,
        amount: 250,
        description: 'Reserva',
        settled: true,
      });
      expect(captured.body?.transactionDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      // O vencimento fica a cargo do backend (padrão: data da transação).
      expect(captured.body).not.toHaveProperty('dueDate');
    });

    it('omits an empty description and sends settled=false when unchecked', async () => {
      const captured = captureTransfer();
      renderModal();
      await fillValidForm();
      await userEvent.click(screen.getByLabelText(/Efetivado/));

      await userEvent.click(screen.getByRole('button', { name: /Transferir/ }));

      await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
      expect(captured.body).not.toHaveProperty('description');
      expect(captured.body?.settled).toBe(false);
    });

    it('selects an item created through the quick item modal', async () => {
      renderModal();
      await waitForOptions();

      await userEvent.click(screen.getByRole('button', { name: 'Novo item' }));
      await userEvent.type(await screen.findByLabelText(/Nome/), createdTransactionItem.name);
      await userEvent.click(screen.getByRole('button', { name: /Salvar/ }));

      await waitFor(() =>
        expect(screen.getByLabelText(/^Item/)).toHaveValue(createdTransactionItem.id),
      );
    });

    it('calls onClose when Cancelar is clicked', async () => {
      renderModal();
      await userEvent.click(screen.getByRole('button', { name: /Cancelar/ }));
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  describe('bad flow', () => {
    it('blocks the same account as source and destination', async () => {
      renderModal();
      await fillValidForm();
      await userEvent.selectOptions(screen.getByLabelText(/Conta de destino/), accountsList[0].id);

      expect(screen.getByText(/deve ser diferente da conta de origem/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Conta de destino/)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByRole('button', { name: /Transferir/ })).toBeDisabled();
    });

    it('keeps submit disabled without a positive amount', async () => {
      renderModal();
      await fillValidForm();
      await userEvent.clear(screen.getByLabelText(/Valor/));
      await userEvent.type(screen.getByLabelText(/Valor/), '0');

      expect(screen.getByRole('button', { name: /Transferir/ })).toBeDisabled();
    });

    it('keeps submit disabled without an item', async () => {
      renderModal();
      await waitForOptions();
      await userEvent.type(screen.getByLabelText(/Valor/), '250');
      await userEvent.selectOptions(screen.getByLabelText(/Conta de origem/), accountsList[0].id);
      await userEvent.selectOptions(screen.getByLabelText(/Conta de destino/), accountsList[1].id);

      expect(screen.getByLabelText(/^Item/)).toHaveValue('');
      expect(screen.getByRole('button', { name: /Transferir/ })).toBeDisabled();
    });

    it('warns when there is no transfer category and blocks submit', async () => {
      server.use(
        http.get(`${BASE}/categories`, () =>
          HttpResponse.json(categoriesList.filter((c) => !c.isTransfer)),
        ),
      );
      renderModal();

      expect(await screen.findByText(/Nenhuma categoria de transferência cadastrada/)).toBeInTheDocument();
      await fillValidForm();
      expect(screen.getByLabelText(/Categoria/)).toBeDisabled();
      expect(screen.getByRole('button', { name: /Transferir/ })).toBeDisabled();
    });

    it('shows an error when the options fail to load', async () => {
      server.use(
        http.get(`${BASE}/accounts`, () => HttpResponse.json({ message: 'boom' }, { status: 500 })),
      );
      renderModal();

      expect(await screen.findByText('Erro ao carregar opções do formulário.')).toBeInTheDocument();
    });

    it('shows an error and stays open when the transfer fails', async () => {
      server.use(
        http.post(`${BASE}/transactions/transfer`, () =>
          HttpResponse.json({ message: 'Internal error' }, { status: 500 }),
        ),
      );
      renderModal();
      await fillValidForm();

      await userEvent.click(screen.getByRole('button', { name: /Transferir/ }));

      expect(await screen.findByText(/Erro ao realizar transferência/)).toBeInTheDocument();
      expect(onSuccess).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: /Transferir/ })).not.toBeDisabled();
    });
  });
});
