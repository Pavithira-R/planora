import { beforeEach, describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import { AttachmentController } from '../../../src/controllers/attachment.controller';
import { AttachmentService } from '../../../src/services/attachment.service';
import { CommentService } from '../../../src/services/comment.service';
import { LabelService } from '../../../src/services/label.service';
import { SubtaskService } from '../../../src/services/subtask.service';
import { prismaMock } from '../../helpers/prisma-mock';
import { asUser, mockNext, mockRequest, mockResponse } from '../../helpers/http';

/**
 * Projects are soft-deleted, so their tasks are still in the database. Every task lookup must ask
 * only for tasks of projects that are not deleted; the database then returns nothing (null) for
 * a task of a deleted project, and the service answers 404.
 */

const PM_ID = 2;
const ONLY_ACTIVE_PROJECTS = { id: 100, project: { isDeleted: false } };

describe('content of deleted projects', () => {
  beforeEach(() => {
    prismaMock.task.findUnique.mockResolvedValue(null); // the task's project is deleted
    prismaMock.projectMember.findFirst.mockResolvedValue({ projectId: 1, userId: PM_ID });
  });

  it.each([
    ['adding a comment', () => CommentService.addComment(100, 'Hello', PM_ID, Role.PROJECT_MANAGER)],
    ['reading comments', () => CommentService.getCommentsForTask(100, PM_ID, Role.PROJECT_MANAGER)],
    ['reading the checklist', () => SubtaskService.getSubtasks(100, PM_ID, Role.PROJECT_MANAGER)],
    ['adding a checklist item', () => SubtaskService.addSubtask(100, 'Draft', PM_ID, Role.PROJECT_MANAGER)],
    ['setting task labels', () => LabelService.setTaskLabels(100, [1], PM_ID, Role.PROJECT_MANAGER)],
    ['reading task attachments', () => AttachmentService.getTaskAttachments(100, PM_ID, Role.PROJECT_MANAGER)],
    [
      'uploading a task attachment',
      () => AttachmentService.createAttachment(100, null, 'a.pdf', Buffer.from('x'), 1, 'application/pdf', PM_ID, Role.PROJECT_MANAGER),
    ],
  ])('%s on a task of a deleted project returns 404', async (_action, run) => {
    await expect(run()).rejects.toMatchObject({ statusCode: 404 });

    expect(prismaMock.task.findUnique.mock.calls[0][0].where).toEqual(ONLY_ACTIVE_PROJECTS);
  });

  describe('existing comments and attachments', () => {
    const ONLY_ACTIVE_COMMENT = { id: 7, task: { project: { isDeleted: false } } };
    const ONLY_ACTIVE_ATTACHMENT = {
      id: 7,
      OR: [{ task: { project: { isDeleted: false } } }, { project: { isDeleted: false } }],
    };

    beforeEach(() => {
      // The database finds nothing because the comment's or attachment's project is deleted
      prismaMock.comment.findUnique.mockResolvedValue(null);
      prismaMock.attachment.findUnique.mockResolvedValue(null);
    });

    it.each([
      ['editing a comment', () => CommentService.updateComment(7, 'Edited', PM_ID), 'comment', ONLY_ACTIVE_COMMENT],
      ['deleting a comment', () => CommentService.deleteComment(7, PM_ID, Role.PROJECT_MANAGER), 'comment', ONLY_ACTIVE_COMMENT],
      ['deleting an attachment', () => AttachmentService.deleteAttachment(7, PM_ID, Role.PROJECT_MANAGER), 'attachment', ONLY_ACTIVE_ATTACHMENT],
      ['renaming an attachment', () => AttachmentService.renameAttachment(7, 'b.pdf', PM_ID, Role.PROJECT_MANAGER), 'attachment', ONLY_ACTIVE_ATTACHMENT],
    ] as const)('%s of a deleted project returns 404', async (_action, run, model, where) => {
      await expect(run()).rejects.toMatchObject({ statusCode: 404 });

      expect(prismaMock[model].findUnique.mock.calls[0][0].where).toEqual(where);
      expect(prismaMock[model].update).not.toHaveBeenCalled();
      expect(prismaMock[model].delete).not.toHaveBeenCalled();
    });

    it('downloading an attachment of a deleted project returns 404', async () => {
      const next = mockNext();

      await AttachmentController.downloadAttachment(
        mockRequest({ params: { id: '7' }, ...asUser(PM_ID, Role.PROJECT_MANAGER) }),
        mockResponse(),
        next
      );

      expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 404 });
      expect(prismaMock.attachment.findUnique.mock.calls[0][0].where).toEqual(ONLY_ACTIVE_ATTACHMENT);
    });
  });

  describe('project attachments', () => {
    beforeEach(() => {
      prismaMock.project.findUnique.mockResolvedValue({ id: 1, ownerId: PM_ID, isDeleted: true });
    });

    it('cannot be read for a deleted project', async () => {
      await expect(AttachmentService.getProjectAttachments(1, PM_ID, Role.PROJECT_MANAGER)).rejects.toMatchObject({
        statusCode: 404,
      });
      expect(prismaMock.attachment.findMany).not.toHaveBeenCalled();
    });

    it('cannot be uploaded to a deleted project', async () => {
      await expect(
        AttachmentService.createAttachment(null, 1, 'a.pdf', Buffer.from('x'), 1, 'application/pdf', PM_ID, Role.PROJECT_MANAGER)
      ).rejects.toMatchObject({ statusCode: 404 });
      expect(prismaMock.attachment.create).not.toHaveBeenCalled();
    });
  });
});
