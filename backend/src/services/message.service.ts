import { Role } from '@prisma/client';
import { prisma } from '../config/database';
import { AppError } from '../utils/AppError';

export const MAX_MESSAGE_LENGTH = 2000;

const SENDER_FIELDS = { id: true, name: true, email: true, role: true } as const;

/**
 * Project chat. The same rules apply to loading old messages (HTTP) and to the live chat (WebSocket):
 * - admins can use the chat of any project that is not deleted
 * - everyone else only the chat of projects they own or belong to
 * - deleted projects have no chat
 */
export class MessageService {
  /** Checks that the user may use the project's chat and returns the project id as a number. */
  public static async assertCanUseChat(projectId: unknown, userId: number, userRole: Role): Promise<number> {
    const id = Number(projectId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid project ID', 400);
    }

    const project = await prisma.project.findUnique({
      where: { id },
      include: { members: { where: { userId }, select: { userId: true } } },
    });
    if (!project || project.isDeleted) {
      throw new AppError('Project not found', 404);
    }

    const isOwnerOrMember = project.ownerId === userId || project.members.length > 0;
    if (userRole !== Role.ADMIN && !isOwnerOrMember) {
      throw new AppError('Access denied to this project.', 403);
    }
    return id;
  }

  /** Old messages of a project, oldest first. */
  public static async getProjectMessages(projectId: unknown, userId: number, userRole: Role) {
    const id = await this.assertCanUseChat(projectId, userId, userRole);

    return prisma.message.findMany({
      where: { projectId: id },
      include: { sender: { select: SENDER_FIELDS } },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Saves a chat message after checking access and the text. */
  public static async sendMessage(projectId: unknown, content: unknown, userId: number, userRole: Role) {
    const text = typeof content === 'string' ? content.trim() : '';
    if (!text) {
      throw new AppError('Message cannot be empty', 400);
    }
    if (text.length > MAX_MESSAGE_LENGTH) {
      throw new AppError(`Message must be at most ${MAX_MESSAGE_LENGTH} characters`, 400);
    }

    const id = await this.assertCanUseChat(projectId, userId, userRole);

    return prisma.message.create({
      data: { projectId: id, senderId: userId, content: text },
      include: { sender: { select: SENDER_FIELDS } },
    });
  }
}
