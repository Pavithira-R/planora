import { describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import { getProjectMessages } from '../../../src/controllers/message.controller';
import { prismaMock } from '../../helpers/prisma-mock';
import { asUser, mockNext, mockRequest, mockResponse } from '../../helpers/http';

const MESSAGES = [{ id: 1, projectId: 5, content: 'Hello', sender: { id: 2, name: 'Pat' } }];

const projectWithMembers = (memberIds: number[]) =>
  prismaMock.project.findUnique.mockResolvedValue({
    id: 5,
    ownerId: 2,
    isDeleted: false,
    members: memberIds.map((userId) => ({ userId })),
  });

describe('getProjectMessages', () => {
  it('returns the chat to a project member, oldest first', async () => {
    projectWithMembers([4]);
    prismaMock.message.findMany.mockResolvedValue(MESSAGES);
    const res = mockResponse();

    await getProjectMessages(mockRequest({ params: { projectId: '5' }, ...asUser(4, Role.COLLABORATOR) }), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ success: true, data: MESSAGES });
    expect(prismaMock.message.findMany.mock.calls[0][0].orderBy).toEqual({ createdAt: 'asc' });
  });

  it('passes a 403 on for users who are not in the project', async () => {
    projectWithMembers([]);
    const next = mockNext();

    await getProjectMessages(mockRequest({ params: { projectId: '5' }, ...asUser(9, Role.COLLABORATOR) }), mockResponse(), next);

    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 403 });
    expect(prismaMock.message.findMany).not.toHaveBeenCalled();
  });
});
