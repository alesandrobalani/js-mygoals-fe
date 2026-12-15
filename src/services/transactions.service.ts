import api from './api';
import type { AccountSummary, CopyTransactionsPayload, CopyTransactionsResult, CreateTransactionPayload, CreateTransferPayload, TransferResult, PaginatedTransactions, StrategicViewTransaction, Transaction, TransactionSummary, UpdateTransactionPayload } from '../types';

export const transactionsService = {
  async getSummary(startDate: string, endDate: string): Promise<TransactionSummary> {
    const { data } = await api.get<TransactionSummary>('/transactions/summary', {
      params: { startDate, endDate },
    });
    return data;
  },

  async search(
    startDate: string,
    endDate: string,
    page: number,
    limit: number,
  ): Promise<PaginatedTransactions> {
    const { data } = await api.get<PaginatedTransactions>('/transactions/search', {
      params: { startDate, endDate, page, limit },
    });
    return data;
  },

  async create(payload: CreateTransactionPayload): Promise<Transaction> {
    const { data } = await api.post<Transaction>('/transactions', payload);
    return data;
  },

  /** Cria a transferência entre contas: despesa na origem e receita no destino, gravadas atomicamente. */
  async transfer(payload: CreateTransferPayload): Promise<TransferResult> {
    const { data } = await api.post<TransferResult>('/transactions/transfer', payload);
    return data;
  },

  async update(id: string, payload: UpdateTransactionPayload): Promise<Transaction> {
    const { data } = await api.put<Transaction>(`/transactions/${id}`, payload);
    return data;
  },

    async getAccountSummary(endDate: string): Promise<AccountSummary[]> {
    const { data } = await api.get<AccountSummary[]>('/transactions/summaryByAccount', {
      params: { endDate },
    });
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/transactions/${id}`);
  },

  async getStrategicView(startDate: string, endDate: string): Promise<StrategicViewTransaction[]> {
    const { data } = await api.get<StrategicViewTransaction[]>('/transactions/strategic-view', {
      params: { startDate, endDate },
    });
    return data;
  },

  /** Copia lançamentos para competências futuras. Com `dryRun`, só calcula a prévia. */
  async copy(payload: CopyTransactionsPayload): Promise<CopyTransactionsResult> {
    const { data } = await api.post<CopyTransactionsResult>('/transactions/copy', payload);
    return data;
  },
};
