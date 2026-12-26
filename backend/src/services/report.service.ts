import { Prisma, Priority, ProjectStatus, Role, Status, UserStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { AppError } from '../utils/AppError';
import { IN_ACTIVE_PROJECT } from '../utils/activeProject';

/** Filters sent with a report request; each one is optional. */
export interface ReportFilters {
  role?: unknown;
  status?: unknown;
  priority?: unknown;
}

/**
 * Returns the filter value if it is one of the allowed values, or undefined when it is empty.
 * Anything else is refused with 400, instead of reaching the database and failing there.
 */
const allowedValue = <T extends Record<string, string>>(
  allowed: T,
  value: unknown,
  field: string
): T[keyof T] | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string' && (Object.values(allowed) as string[]).includes(value)) {
    return value as T[keyof T];
  }
  throw new AppError(`Invalid ${field} filter: ${String(value)}`, 400);
};

export class ReportService {
  public static async generateReport(entity: string, filters: ReportFilters | null = {}) {
    filters = filters ?? {};
    switch (entity) {
      case 'USERS':
        return this.getUsersReport(filters);
      case 'PROJECTS':
        return this.getProjectsReport(filters);
      case 'TASKS':
        return this.getTasksReport(filters);
      default:
        throw new AppError('Invalid report entity', 400);
    }
  }

  private static async getUsersReport(filters: ReportFilters) {
    const where: Prisma.UserWhereInput = {
      role: allowedValue(Role, filters.role, 'role'),
      status: allowedValue(UserStatus, filters.status, 'status'),
    };

    const users = await prisma.user.findMany({
      where,
      include: {
        ownedProjects: { select: { id: true } },
        projectMembers: { select: { id: true } },
      },
      orderBy: { createdAt: 'desc' }
    });

    return users.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
      ownedProjectsCount: u.ownedProjects.length,
      joinedProjectsCount: u.projectMembers.length,
    }));
  }

  private static async getProjectsReport(filters: ReportFilters) {
    const where: Prisma.ProjectWhereInput = {
      isDeleted: false,
      status: allowedValue(ProjectStatus, filters.status, 'status'),
    };

    const projects = await prisma.project.findMany({
      where,
      include: {
        owner: { select: { name: true } },
        members: { select: { id: true } },
        tasks: { select: { id: true } },
      },
      orderBy: { createdAt: 'desc' }
    });

    return projects.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      ownerName: p.owner.name,
      status: p.status,
      membersCount: p.members.length,
      tasksCount: p.tasks.length,
      startDate: p.startDate,
      endDate: p.endDate,
    }));
  }

  private static async getTasksReport(filters: ReportFilters) {
    // Tasks of deleted projects are left out, like everywhere else in the app
    const where: Prisma.TaskWhereInput = {
      ...IN_ACTIVE_PROJECT,
      status: allowedValue(Status, filters.status, 'status'),
      priority: allowedValue(Priority, filters.priority, 'priority'),
    };

    const tasks = await prisma.task.findMany({
      where,
      include: {
        project: { select: { name: true } },
        creator: { select: { name: true } },
        assignees: {
          include: { user: { select: { name: true } } }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return tasks.map(t => ({
      id: t.id,
      title: t.title,
      projectName: t.project.name,
      creatorName: t.creator.name,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
      assignees: t.assignees.map(a => a.user.name).join(', '),
    }));
  }
}
