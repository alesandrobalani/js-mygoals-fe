import { describe, it, expect, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { transactionsService } from '../transactions.service';
import { accountSummaryList, buildTransferResult, createdTransaction, paginatedTransactions, transactionSummary } from '../../test/mocks/fixtures';
import { server } from '../../test/mocks/server';

describe('transactionsService', () => {
  beforeEach(() => {
    localStorage.setItem('accessToken', 'mock-access-token');
  });

  describe('getSummary', () => {
    it('returns the transaction summary for the given period', async () => {
      const result = await transactionsService.getSummary('2026-04-01', '2026-04-30');

      expect(result.incomeSettled).toBe(transactionSummary.incomeSettled);
      expect(result.expenseSettled).toBe(transactionSummary.expenseSettled);
    });

    it('throws when the backend returns an unexpected error', async () => {
      server.use(
        http.get('http://localhost:3000/transactions/summary', () =>
          HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 }),
        ),
      );

      await expect(
        transactionsService.getSummary('2026-04-01', '2026-04-30'),
      ).rejects.toThrow();
    });
  });

  describe('search', () => {
    it('returns paginated transactions for the given period', async () => {
      const result = await transactionsService.search('2026-04-01', '2026-04-30', 1, 20);

      expect(result.data).toHaveLength(paginatedTransactions.data.length);
      expect(result.total).toBe(paginatedTransactions.total);
      expect(result.page).toBe(paginatedTransactions.page);
      expect(result.totalPages).toBe(paginatedTransactions.totalPages);
    });

    it('throws when the backend returns an unexpected error', async () => {
      server.use(
        http.get('http://localhost:3000/transactions/search', () =>
          HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 }),
        ),
      );

      await expect(
        transactionsService.search('2026-04-01', '2026-04-30', 1, 20),
      ).rejects.toThrow();
    });
  });

  describe('create', () => {
    it('returns the created transaction', async () => {
      const result = await transactionsService.create({
        type: createdTransaction.type,
        amount: createdTransaction.amount,
        transactionDate: createdTransaction.transactionDate,
        categoryId: createdTransaction.category.id,
        accountId: 'acc-1',
        transactionItemId: 'item-1',
        description: createdTransaction.description,
        settled: true,
      });

      expect(result.id).toBe(createdTransaction.id);
      expect(result.amount).toBe(createdTransaction.amount);
    });

    it('throws when the backend returns an unexpected error', async () => {
      server.use(
        http.post('http://localhost:3000/transactions', () =>
          HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 }),
        ),
      );

      await expect(
        transactionsService.create({
          type: 'expense',
          amount: 100,
          transactionDate: '2026-04-20',
          categoryId: 'cat-1',
          accountId: 'acc-1',
          transactionItemId: 'item-1',
        }),
      ).rejects.toThrow();
    });
  });

  describe('getAccountSummary', () => {
    it('returns the transaction account summary until the given date', async () => {
      const result = await transactionsService.getAccountSummary('2026-04-30');

      expect(result).toHaveLength(2);
      expect(result[0].accountName).toBe('Conta Corrente');
      expect(result[0].incomeSettled).toBe(accountSummaryList[0].incomeSettled);
      expect(result[0].expenseSettled).toBe(accountSummaryList[0].expenseSettled);
      expect(result[1].accountName).toBe('Poupança');
      expect(result[1].incomeSettled).toBe(accountSummaryList[1].incomeSettled);
      expect(result[1].expenseSettled).toBe(accountSummaryList[1].expenseSettled);
    });

    it('throws when the backend returns an unexpected error', async () => {
      server.use(
        http.get('http://localhost:3000/transactions/summaryByAccount', () =>
          HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 }),
        ),
      );

      await expect(
        transactionsService.getAccountSummary('2026-04-30'),
      ).rejects.toThrow();
    });
  });

  describe('copy', () => {
    it('posts the payload and returns the copy result', async () => {
      let body: unknown;
      server.use(
        http.post('http://localhost:3000/transactions/copy', async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ dryRun: true, created: [], skipped: [] });
        }),
      );

      const payload = { transactionIds: ['tx-2'], targetMonths: ['2026-05'], dryRun: true };
      const result = await transactionsService.copy(payload);

      expect(body).toEqual(payload);
      expect(result).toEqual({ dryRun: true, created: [], skipped: [] });
    });

    it('returns one created item per transaction and target month', async () => {
      const result = await transactionsService.copy({
        transactionIds: ['tx-2', 'tx-3'],
        targetMonths: ['2026-05', '2026-06'],
      });

      expect(result.dryRun).toBe(false);
      expect(result.created).toHaveLength(4);
      expect(result.created[0]).toMatchObject({ sourceId: 'tx-2', targetMonth: '2026-05', dueDate: '2026-05-10' });
    });

    it('throws when the backend rejects transfers with 400', async () => {
      server.use(
        http.post('http://localhost:3000/transactions/copy', () =>
          HttpResponse.json({ message: 'Transfer transactions cannot be copied', transferIds: ['tx-x'] }, { status: 400 }),
        ),
      );

      await expect(
        transactionsService.copy({ transactionIds: ['tx-x'], targetMonths: ['2026-05'] }),
      ).rejects.toThrow();
    });
  });

  describe('transfer', () => {
    const payload = {
      debitAccountId: 'acc-1',
      creditAccountId: 'acc-2',
      categoryId: 'cat-transfer',
      transactionItemId: 'item-1',
      amount: 250,
      transactionDate: '2026-04-10',
    };

    it('posts to /transactions/transfer and returns the linked pair', async () => {
      let capturedBody: unknown;
      server.use(
        http.post('http://localhost:3000/transactions/transfer', async ({ request }) => {
          capturedBody = await request.json();
          return HttpResponse.json(buildTransferResult(payload), { status: 201 });
        }),
      );

      const result = await transactionsService.transfer(payload);

      expect(capturedBody).toEqual(payload);
      expect(result.debit).toMatchObject({ type: 'expense', amount: 250, account: { id: 'acc-1' } });
      expect(result.credit).toMatchObject({ type: 'income', amount: 250, account: { id: 'acc-2' } });
      expect(result.debit.transferId).toBe(result.credit.transferId);
    });

    it('throws when the backend rejects the transfer with 400', async () => {
      server.use(
        http.post('http://localhost:3000/transactions/transfer', () =>
          HttpResponse.json({ message: 'Source and destination accounts must be different' }, { status: 400 }),
        ),
      );

      await expect(transactionsService.transfer({ ...payload, creditAccountId: 'acc-1' })).rejects.toThrow();
    });
  });
});
