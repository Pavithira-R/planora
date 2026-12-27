import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Messages from '../../src/pages/Messages';
import { getSocket } from '../../src/services/socket';

const toast = { success: vi.fn(), error: vi.fn() };

vi.mock('../../src/hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 4, name: 'Sam', role: 'COLLABORATOR' } }),
}));
vi.mock('../../src/hooks/useToast', () => ({ useToast: () => toast }));
vi.mock('../../src/components/DashboardLayout', () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock('../../src/services/projectService', () => ({
  default: {
    getAllProjects: vi.fn().mockResolvedValue({
      success: true,
      data: [{ id: 5, name: 'Website', owner: { id: 2 }, members: [{ userId: 4 }] }],
    }),
  },
}));
vi.mock('../../src/services/api', () => ({
  default: { get: vi.fn().mockResolvedValue({ data: { success: true, data: [] } }) },
}));
vi.mock('../../src/services/socket', () => ({ getSocket: vi.fn() }));

// A stand-in socket that remembers its listeners so the test can play server events
const createSocket = () => {
  const listeners = {};
  return {
    listeners,
    emit: vi.fn(),
    on: vi.fn((event, handler) => {
      listeners[event] = handler;
    }),
    off: vi.fn((event) => {
      delete listeners[event];
    }),
  };
};

describe('Messages', () => {
  let socket;

  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    toast.error.mockReset();
    socket = createSocket();
    getSocket.mockReturnValue(socket);
  });

  it('joins the first project chat and sends typed messages', async () => {
    render(<Messages />);

    await screen.findByPlaceholderText('Type a message...');
    expect(socket.emit).toHaveBeenCalledWith('joinProject', 5);

    await userEvent.type(screen.getByPlaceholderText('Type a message...'), '  Hello team ');
    await userEvent.click(screen.getByRole('button', { name: /send/i }));

    expect(socket.emit).toHaveBeenCalledWith('sendMessage', { projectId: 5, content: 'Hello team' });
  });

  it('shows the reason when the server refuses a chat action', async () => {
    render(<Messages />);
    await screen.findByPlaceholderText('Type a message...');

    act(() => socket.listeners.chatError({ message: 'Access denied to this project.' }));

    expect(toast.error).toHaveBeenCalledWith('Access denied to this project.');
  });

  it('limits the message box to the server limit', async () => {
    render(<Messages />);

    expect(await screen.findByPlaceholderText('Type a message...')).toHaveAttribute('maxLength', '2000');
  });
});
