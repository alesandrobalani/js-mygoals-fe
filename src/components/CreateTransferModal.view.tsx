import type { Account, TransactionCategory, TransactionItem } from '../types';

interface CreateTransferModalViewProps {
  amount: string;
  debitAccountId: string;
  creditAccountId: string;
  transactionDate: string;
  categoryId: string;
  transactionItemId: string;
  description: string;
  settled: boolean;
  accounts: Account[];
  /** Somente categorias com `isTransfer`. */
  transferCategories: TransactionCategory[];
  transactionItems: TransactionItem[];
  loadingOptions: boolean;
  submitting: boolean;
  error: string;
  sameAccount: boolean;
  noTransferCategory: boolean;
  isValid: boolean;
  onAmountChange: (v: string) => void;
  onDebitAccountChange: (v: string) => void;
  onCreditAccountChange: (v: string) => void;
  onTransactionDateChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
  onTransactionItemChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
  onSettledChange: (v: boolean) => void;
  onOpenQuickTransactionItem: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

const inputClass =
  'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 disabled:bg-slate-100';

const labelClass = 'block text-sm font-medium text-slate-700 mb-1';

export function CreateTransferModalView({
  amount,
  debitAccountId,
  creditAccountId,
  transactionDate,
  categoryId,
  transactionItemId,
  description,
  settled,
  accounts,
  transferCategories,
  transactionItems,
  loadingOptions,
  submitting,
  error,
  sameAccount,
  noTransferCategory,
  isValid,
  onAmountChange,
  onDebitAccountChange,
  onCreditAccountChange,
  onTransactionDateChange,
  onCategoryChange,
  onTransactionItemChange,
  onDescriptionChange,
  onSettledChange,
  onOpenQuickTransactionItem,
  onSubmit,
  onClose,
}: CreateTransferModalViewProps) {
  const optionsDisabled = loadingOptions || submitting;
  const placeholder = loadingOptions ? 'Carregando...' : 'Selecione';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transfer-title"
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto"
      >
        <h2 id="transfer-title" className="text-lg font-semibold text-slate-800 mb-1">Transferência entre contas</h2>
        <p className="text-sm text-slate-500 mb-5">
          Cria uma despesa na conta de origem e uma receita na conta de destino, juntas.
        </p>

        {error && (
          <div role="alert" className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
            {error}
          </div>
        )}

        {noTransferCategory && (
          <div role="alert" className="mb-4 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700">
            Nenhuma categoria de transferência cadastrada. Cadastre uma categoria marcada como transferência para continuar.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="transfer-amount" className={labelClass}>Valor (R$) *</label>
            <input
              id="transfer-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              className={inputClass}
              placeholder="0,00"
              value={amount}
              onChange={(e) => onAmountChange(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div>
            <label htmlFor="transfer-date" className={labelClass}>Data *</label>
            <input
              id="transfer-date"
              type="date"
              className={inputClass}
              value={transactionDate}
              onChange={(e) => onTransactionDateChange(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div>
            <label htmlFor="transfer-debit-account" className={labelClass}>Conta de origem *</label>
            <select
              id="transfer-debit-account"
              className={inputClass}
              value={debitAccountId}
              onChange={(e) => onDebitAccountChange(e.target.value)}
              disabled={optionsDisabled}
            >
              <option value="">{placeholder}</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="transfer-credit-account" className={labelClass}>Conta de destino *</label>
            <select
              id="transfer-credit-account"
              className={inputClass}
              value={creditAccountId}
              onChange={(e) => onCreditAccountChange(e.target.value)}
              disabled={optionsDisabled}
              aria-invalid={sameAccount}
              aria-describedby={sameAccount ? 'transfer-same-account' : undefined}
            >
              <option value="">{placeholder}</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>

          {sameAccount && (
            <p id="transfer-same-account" className="sm:col-span-2 -mt-2 text-sm text-red-600">
              A conta de destino deve ser diferente da conta de origem.
            </p>
          )}

          <div>
            <label htmlFor="transfer-category" className={labelClass}>Categoria *</label>
            <select
              id="transfer-category"
              className={inputClass}
              value={categoryId}
              onChange={(e) => onCategoryChange(e.target.value)}
              disabled={optionsDisabled || noTransferCategory}
            >
              {transferCategories.length === 0 && <option value="">{loadingOptions ? 'Carregando...' : 'Nenhuma'}</option>}
              {transferCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="transfer-item" className={labelClass}>Item *</label>
            <div className="flex gap-2">
              <select
                id="transfer-item"
                className={inputClass}
                value={transactionItemId}
                onChange={(e) => onTransactionItemChange(e.target.value)}
                disabled={optionsDisabled}
              >
                <option value="">{placeholder}</option>
                {transactionItems.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={onOpenQuickTransactionItem}
                disabled={submitting}
                title="Novo item"
                aria-label="Novo item"
                className="px-3 py-2 text-sky-600 border border-slate-300 rounded-lg hover:bg-sky-50 disabled:opacity-40 text-sm font-bold shrink-0"
              >
                +
              </button>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="transfer-description" className={labelClass}>Descrição</label>
            <input
              id="transfer-description"
              type="text"
              className={inputClass}
              placeholder="Descrição opcional"
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="sm:col-span-2 flex items-center gap-2">
            <input
              id="transfer-settled"
              type="checkbox"
              className="form-checkbox text-sky-600 border-slate-300 rounded focus:ring-sky-500"
              checked={settled}
              onChange={(e) => onSettledChange(e.target.checked)}
              disabled={submitting}
            />
            <label htmlFor="transfer-settled" className="text-sm text-slate-600">Efetivado</label>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!isValid || submitting}
            className="px-4 py-2 text-sm font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {submitting && (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            Transferir
          </button>
        </div>
      </div>
    </div>
  );
}
