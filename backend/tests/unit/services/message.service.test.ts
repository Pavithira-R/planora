import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@prisma/client';
import type { Socket } from 'socket.io';
import { MAX_MESSAGE_LENGTH, MessageService } from '../../../src/services/message.service';
import { SocketService } from '../../../src/services/socket.service';
import { prismaMock } from '../../helpers/prisma-mock';

const ADMIN_ID = 1;
const OWNER_ID = 2;
const MEMBER_ID = 4;
const OUTSIDER_ID = 9;

// project.findUnique only returns the members matching the asked user, like the real query
const mockProject = (overrides: object = {}) =>
  prismaMock.project.findUnique.mockImplementation(async ({ where, include }) => ({
    id: where.id,
    ownerId: OWNER_ID,
    isDeleted: false,
    members: [MEMBER_ID].filter((id) => id === include.members.where.userId).map((userId) => ({ userId })),
    ...overrides,
  }));

describe('MessageService', () => {
  beforeEach(() => {
    mockProject();
    prismaMock.message.create.mockImplementation(async ({ data }) => ({ id: 1, ...data }));
  });

  describe('assertCanUseChat', () => {
    it.each([
      ['the owner', OWNER_ID, Role.PROJECT_MANAGER],
      ['a member', MEMBER_ID, Role.COLLABORATOR],
      ['an admin', ADMIN_ID, Role.ADMIN],
    ])('lets %s use the chat', async (_who, userId, role) => {
      await expect(MessageService.assertCanUseChat('5', userId, role)).resolves.toBe(5);
    });

    it('blocks users outside the project', async () => {
      await expect(MessageService.assertCanUseChat(5, OUTSIDER_ID, Role.PROJECT_MANAGER)).rejects.toMatchObject({
        statusCode: 403,
      });
    });

    it('treats deleted or missing projects as not found, even for admins', async () => {
      mockProject({ isDeleted: true });
      await expect(MessageService.assertCanUseChat(5, ADMIN_ID, Role.ADMIN)).rejects.toMatchObject({ statusCode: 404 });

      prismaMock.project.findUnique.mockResolvedValue(null);
      await expect(MessageService.assertCanUseChat(5, OWNER_ID, Role.PROJECT_MANAGER)).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    it.each(['abc', '', null, -1, 1.5, { id: 5 }])('rejects the project id %o', async (projectId) => {
      await expect(MessageService.assertCanUseChat(projectId, OWNER_ID, Role.PROJECT_MANAGER)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(prismaMock.project.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('sendMessage', () => {
    it('saves the trimmed message for a member', async () => {
      const message = await MessageService.sendMessage(5, '  Hello team  ', MEMBER_ID, Role.COLLABORATOR);

      expect(message).toMatchObject({ projectId: 5, senderId: MEMBER_ID, content: 'Hello team' });
    });

    it.each([
      ['an empty message', '   '],
      ['a message that is not text', { text: 'hi' }],
      ['a message that is too long', 'x'.repeat(MAX_MESSAGE_LENGTH + 1)],
    ])('rejects %s', async (_case, content) => {
      await expect(MessageService.sendMessage(5, content, MEMBER_ID, Role.COLLABORATOR)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(prismaMock.message.create).not.toHaveBeenCalled();
    });

    it('does not save messages from users outside the project', async () => {
      await expect(MessageService.sendMessage(5, 'Hi', OUTSIDER_ID, Role.COLLABORATOR)).rejects.toMatchObject({
        statusCode: 403,
      });
      expect(prismaMock.message.create).not.toHaveBeenCalled();
    });
  });
});

describe('live chat handlers', () => {
  const fakeSocket = (userId: number, role: Role) =>
    ({ data: { userId, role }, join: vi.fn(), emit: vi.fn() }) as unknown as Socket & { join: ReturnType<typeof vi.fn>; emit: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockProject();
    prismaMock.message.create.mockImplementation(async ({ data }) => ({ id: 1, ...data }));
  });

  it('lets a member join the project room', async () => {
    const socket = fakeSocket(MEMBER_ID, Role.COLLABORATOR);

    await SocketService.handleJoinProject(socket, 5);

    expect(socket.join).toHaveBeenCalledWith('project_5');
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it('keeps users outside the project out of the room and tells them why', async () => {
    const socket = fakeSocket(OUTSIDER_ID, Role.COLLABORATOR);

    await SocketService.handleJoinProject(socket, 5);

    expect(socket.join).not.toHaveBeenCalled();
    expect(socket.emit).toHaveBeenCalledWith('chatError', { message: 'Access denied to this project.' });
  });

  it('sends a member message to everyone in the room', async () => {
    const broadcast = vi.spyOn(SocketService, 'broadcastToProject').mockImplementation(() => {});

    await SocketService.handleSendMessage(fakeSocket(MEMBER_ID, Role.COLLABORATOR), { projectId: 5, content: 'Hi' });

    expect(broadcast).toHaveBeenCalledWith(5, 'receiveMessage', expect.objectContaining({ content: 'Hi', senderId: MEMBER_ID }));
  });

  it('does not save or send messages from users outside the project', async () => {
    const broadcast = vi.spyOn(SocketService, 'broadcastToProject').mockImplementation(() => {});
    const socket = fakeSocket(OUTSIDER_ID, Role.COLLABORATOR);

    await SocketService.handleSendMessage(socket, { projectId: 5, content: 'Hi' });

    expect(prismaMock.message.create).not.toHaveBeenCalled();
    expect(broadcast).not.toHaveBeenCalled();
    expect(socket.emit).toHaveBeenCalledWith('chatError', { message: 'Access denied to this project.' });
  });

  it('gives a general message for unexpected errors and logs the details', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    prismaMock.message.create.mockRejectedValue(new Error('database connection lost'));
    const socket = fakeSocket(MEMBER_ID, Role.COLLABORATOR);

    await SocketService.handleSendMessage(socket, { projectId: 5, content: 'Hi' });

    expect(socket.emit).toHaveBeenCalledWith('chatError', { message: 'Message could not be sent' });
  });

  it('handles a message without any data', async () => {
    const socket = fakeSocket(MEMBER_ID, Role.COLLABORATOR);

    await SocketService.handleSendMessage(socket, undefined);

    expect(socket.emit).toHaveBeenCalledWith('chatError', { message: 'Message cannot be empty' });
  });
});
