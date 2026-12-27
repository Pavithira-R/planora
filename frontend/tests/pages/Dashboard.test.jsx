import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../../src/pages/Dashboard';
import api from '../../src/services/api';

vi.mock('../../src/services/api', () => ({ default: { get: vi.fn() } }));
vi.mock('../../src/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 1, role: 'ADMIN' } }) }));
vi.mock('../../src/components/DashboardLayout', () => ({ default: ({ children }) => <div>{children}</div> }));

// Same shape as the replies from the backend
const replies = {
  '/admin/users': [
    { id: 1, name: 'Asha Admin', email: 'asha@example.com', isActive: true, role: { id: 1, name: 'ADMIN' } },
    { id: 2, name: 'Pavan Manager', email: 'pavan@example.com', isActive: true, role: { id: 2, name: 'PROJECT_MANAGER' } },
    { id: 3, name: 'Chen Member', email: 'chen@example.com', isActive: false, role: { id: 3, name: 'COLLABORATOR' } },
  ],
  '/projects': [{ id: 1, name: 'Website' }],
};

const cardValue = (title) => screen.getByText(title).nextElementSibling;

describe('Dashboard for admins', () => {
  beforeEach(() => {
    api.get.mockImplementation(async (url) => ({ data: { success: true, data: replies[url] } }));
    render(<Dashboard />, { wrapper: MemoryRouter });
  });

  it('shows the number of users, active accounts and workspaces', async () => {
    await screen.findByText('Asha Admin');

    expect(cardValue('Total System Users')).toHaveTextContent('3');
    expect(cardValue('Active Accounts')).toHaveTextContent('2');
    expect(cardValue('Total Workspaces')).toHaveTextContent('1');
  });

  it('lists recently added users with their role', async () => {
    expect(await screen.findByText('Pavan Manager')).toBeInTheDocument();
    expect(screen.getByText('PROJECT_MANAGER')).toBeInTheDocument();
  });
});
