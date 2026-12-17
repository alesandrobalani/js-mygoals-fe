import { MonthNavigatorView } from '../components/MonthNavigator.view';

interface StatCard {
  label: string;
  value: string;
  color: string;
}

interface DashboardViewProps {
  userName: string | undefined;
  cards: StatCard[];
  error: string;
  year: number;
  month: number;
  onOpenModal: () => void;
  onOpenTransfer: () => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onMonthChange: (year: number, month: number) => void;
}

export function DashboardView({
  userName,
  cards,
  error,
  year,
  month,
  onOpenModal,
  onOpenTransfer,
  onPrevMonth,
  onNextMonth,
  onMonthChange,
}: DashboardViewProps) {
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-2">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800 truncate">
          {userName ? `Olá, ${userName}!` : 'Olá!'}
        </h1>
        {/* Celular: botões dividem a largura; a partir de sm, alinhados à direita. */}
        <div className="grid grid-cols-2 sm:flex gap-2 shrink-0">
          <button
            onClick={onOpenTransfer}
            className="px-3 sm:px-4 py-2 border border-sky-600 text-sky-700 hover:bg-sky-50 text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            ⇄ Transferência
          </button>
          <button
            onClick={onOpenModal}
            className="px-3 sm:px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            + Nova Transação
          </button>
        </div>
      </div>
      <p className="hidden sm:block text-slate-500 mb-6">Bem-vindo ao MyGoals — seu controle financeiro familiar.</p>

      <MonthNavigatorView
        year={year}
        month={month}
        onPrev={onPrevMonth}
        onNext={onNextMonth}
        onChange={onMonthChange}
      />

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}

      {/*
        Os cards vêm em pares por tipo (estimado, efetivado). Celular: 2 colunas, uma linha por tipo.
        Desktop: 2 linhas preenchidas por coluna, uma coluna por tipo (estimado em cima, efetivado embaixo).
      */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3 lg:grid-rows-2 lg:grid-flow-col">
        {cards.map((card) => (
          <div
            key={card.label}
            className="min-w-0 bg-white border border-slate-200 rounded-xl px-3 py-2 sm:px-4 sm:py-3 shadow-sm"
          >
            <p className="text-xs sm:text-sm text-slate-500 leading-tight">{card.label}</p>
            <p className={`text-base sm:text-xl font-bold tabular-nums leading-tight mt-0.5 ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
