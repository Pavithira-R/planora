import type { Prisma } from '@prisma/client';

/**
 * Projects are soft-deleted (isDeleted = true), so their tasks stay in the database.
 * Add this to a task query so tasks of deleted projects are treated as if they no longer exist:
 *
 *   prisma.task.findUnique({ where: { id: taskId, ...IN_ACTIVE_PROJECT } })
 */
export const IN_ACTIVE_PROJECT = { project: { isDeleted: false } } satisfies Prisma.TaskWhereInput;

/** The same rule for comments, which belong to a task. */
export const COMMENT_IN_ACTIVE_PROJECT = { task: IN_ACTIVE_PROJECT } satisfies Prisma.CommentWhereInput;

/** The same rule for attachments, which belong either to a task or directly to a project. */
export const ATTACHMENT_IN_ACTIVE_PROJECT = {
  OR: [{ task: IN_ACTIVE_PROJECT }, { project: { isDeleted: false } }],
} satisfies Prisma.AttachmentWhereInput;
