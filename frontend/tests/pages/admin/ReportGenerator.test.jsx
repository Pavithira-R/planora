import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportGenerator from '../../../src/pages/admin/ReportGenerator';
import api from '../../../src/services/api';

vi.mock('../../../src/components/DashboardLayout', () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock('../../../src/services/api', () => ({
  default: { post: vi.fn().mockResolvedValue({ data: { success: true, data: [] } }) },
}));

describe('ReportGenerator', () => {
  it('can filter the tasks report by every task status, including Backlog', async () => {
    render(<ReportGenerator />);
    const [dataSource] = screen.getAllByRole('combobox');
    await userEvent.selectOptions(dataSource, 'TASKS');

    const statusFilter = screen.getAllByRole('combobox')[1];
    const statuses = within(statusFilter).getAllByRole('option').map((option) => option.value);
    expect(statuses).toEqual(['ALL', 'BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'COMPLETED', 'BLOCKED']);

    await userEvent.selectOptions(statusFilter, 'BACKLOG');
    await userEvent.click(screen.getByRole('button', { name: /fetch data/i }));

    expect(api.post).toHaveBeenCalledWith('/reports/generate', { entity: 'TASKS', filters: { status: 'BACKLOG' } });
  });
});
