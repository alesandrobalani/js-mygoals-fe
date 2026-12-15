import { useState } from 'react';
import type { TransactionItem } from '../types';
import { transactionsService } from '../services/transactions.service';
import { categoriesService } from '../services/categories.service';
import { accountsService } from '../services/accounts.service';
import { transactionItemsService } from '../services/transaction-items.service';
import { useAsync } from '../hooks/useAsync';
import { toISODate } from '../utils/date';
import { CreateTransferModalView } from './CreateTransferModal.view';
import { CreateTransactionItemQuickModal } from './CreateTransactionItemQuickModal';

interface CreateTransferModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const loadOptions = () =>
  Promise.all([categoriesService.getAll(), accountsService.getAll(), transactionItemsService.getAll()]);

/** Item sugerido: o primeiro cujo nome contém "transfer" (ignora maiúsculas e acentos). */
function suggestItem(items: TransactionItem[]): string {
  const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return items.find((i) => normalize(i.name).includes('transfer'))?.id ?? '';
}

export function CreateTransferModal({ onClose, onSuccess }: CreateTransferModalProps) {
  const [amount, setAmount] = useState('');
  const [debitAccountId, setDebitAccountId] = useState('');
  const [creditAccountId, setCreditAccountId] = useState('');
  const [transactionDate, setTransactionDate] = useState(() => toISODate(new Date()));
  // '' = o usuário ainda não escolheu; nesse caso usamos a sugestão derivada das opções.
  const [chosenCategoryId, setChosenCategoryId] = useState('');
  const [chosenItemId, setChosenItemId] = useState('');
  const [description, setDescription] = useState('');
  const [settled, setSettled] = useState(true);
  const [createdItems, setCreatedItems] = useState<TransactionItem[]>([]);
  const [isQuickItemOpen, setIsQuickItemOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const { data: options, loading: loadingOptions, error: optionsError } = useAsync(loadOptions, []);
  const [categories = [], accounts = [], loadedItems = []] = options ?? [];

  const transferCategories = categories.filter((c) => c.isTransfer);
  const transactionItems = [...loadedItems, ...createdItems];
  const categoryId = chosenCategoryId || transferCategories[0]?.id || '';
  const transactionItemId = chosenItemId || suggestItem(transactionItems);

  const sameAccount = debitAccountId !== '' && debitAccountId === creditAccountId;
  const noTransferCategory = !loadingOptions && !optionsError && transferCategories.length === 0;

  const isValid =
    Number(amount) > 0 &&
    debitAccountId !== '' &&
    creditAccountId !== '' &&
    !sameAccount &&
    transactionDate !== '' &&
    categoryId !== '' &&
    transactionItemId !== '';

  let error = submitError;
  if (!error && optionsError) error = 'Erro ao carregar opções do formulário.';

  function handleItemCreated(item: TransactionItem) {
    setCreatedItems((prev) => [...prev, item]);
    setChosenItemId(item.id);
    setIsQuickItemOpen(false);
  }

  async function handleSubmit() {
    if (!isValid) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await transactionsService.transfer({
        debitAccountId,
        creditAccountId,
        categoryId,
        transactionItemId,
        amount: Number(amount),
        transactionDate,
        description: description.trim() || undefined,
        settled,
      });
      onSuccess();
      onClose();
    } catch {
      setSubmitError('Erro ao realizar transferência. Nenhum lançamento foi criado; tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <CreateTransferModalView
        amount={amount}
        debitAccountId={debitAccountId}
        creditAccountId={creditAccountId}
        transactionDate={transactionDate}
        categoryId={categoryId}
        transactionItemId={transactionItemId}
        description={description}
        settled={settled}
        accounts={accounts}
        transferCategories={transferCategories}
        transactionItems={transactionItems}
        loadingOptions={loadingOptions}
        submitting={submitting}
        error={error}
        sameAccount={sameAccount}
        noTransferCategory={noTransferCategory}
        isValid={isValid}
        onAmountChange={setAmount}
        onDebitAccountChange={setDebitAccountId}
        onCreditAccountChange={setCreditAccountId}
        onTransactionDateChange={setTransactionDate}
        onCategoryChange={setChosenCategoryId}
        onTransactionItemChange={setChosenItemId}
        onDescriptionChange={setDescription}
        onSettledChange={setSettled}
        onOpenQuickTransactionItem={() => setIsQuickItemOpen(true)}
        onSubmit={handleSubmit}
        onClose={onClose}
      />
      {isQuickItemOpen && (
        <CreateTransactionItemQuickModal
          onClose={() => setIsQuickItemOpen(false)}
          onSuccess={handleItemCreated}
        />
      )}
    </>
  );
}
