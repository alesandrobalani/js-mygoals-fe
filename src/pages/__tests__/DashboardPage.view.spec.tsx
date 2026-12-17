import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DashboardView } from '../DashboardPage.view';

const baseProps = {
  cards: [{ label: 'Saldo efetivado total', value: 'R$ 10,00', color: 'text-sky-600' }],
  error: '',
  year: 2026,
  month: 11,
  onOpenModal: vi.fn(),
  onOpenTransfer: vi.fn(),
  onPrevMonth: vi.fn(),
  onNextMonth: vi.fn(),
  onMonthChange: vi.fn(),
};

describe('DashboardView', () => {
  it('cumprimenta o usuário pelo nome', () => {
    render(<DashboardView {...baseProps} userName="Maria" />);
    expect(screen.getByRole('heading', { name: 'Olá, Maria!' })).toBeInTheDocument();
  });

  it('sem nome, mostra só "Olá!" em vez de "Olá, !"', () => {
    render(<DashboardView {...baseProps} userName={undefined} />);
    expect(screen.getByRole('heading', { name: 'Olá!' })).toBeInTheDocument();
    expect(screen.queryByText(/Olá, !/)).not.toBeInTheDocument();
  });
});
