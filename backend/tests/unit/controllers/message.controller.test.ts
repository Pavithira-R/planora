import { describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import { getProjectMessages } from '../../../src/controllers/message.controller';
import { prismaMock } from '../../helpers/prisma-mock';
import { asUser, mockRequest, mockResponse } from '../../helpers/http';

const MESSAGES = [{ id: 1, projectId: 5, content: 'Hello', sender: { id: 2, name: 'Pat' } }];

describe('getProjectMessages', () => {
  it('uses the shared database client and returns the chat to a project member, oldest first', async () => {
    prismaMock.projectMember.findFirst.mockResolvedValue({ projectId: 5, userId: 4 });
    prismaMock.project.findFirst.mockResolvedValue(null);
    prismaMock.message.findMany.mockResolvedValue(MESSAGES);
    const res = mockResponse();

    await getProjectMessages(mockRequest({ params: { projectId: '5' }, ...asUser(4, Role.COLLABORATOR) }), res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ success: true, data: MESSAGES });
    expect(prismaMock.message.findMany.mock.calls[0][0].orderBy).toEqual({ createdAt: 'asc' });
  });

  it('blocks users who are not in the project', async () => {
    prismaMock.projectMember.findFirst.mockResolvedValue(null);
    prismaMock.project.findFirst.mockResolvedValue(null);
    const res = mockResponse();

    await getProjectMessages(mockRequest({ params: { projectId: '5' }, ...asUser(9, Role.COLLABORATOR) }), res);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.message.findMany).not.toHaveBeenCalled();
  });
});
