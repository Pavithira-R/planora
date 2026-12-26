import { beforeEach, describe, expect, it } from 'vitest';
import { ReportService } from '../../../src/services/report.service';
import { prismaMock } from '../../helpers/prisma-mock';

describe('ReportService', () => {
  beforeEach(() => {
    prismaMock.user.findMany.mockResolvedValue([]);
    prismaMock.project.findMany.mockResolvedValue([]);
    prismaMock.task.findMany.mockResolvedValue([]);
  });

  it('rejects an unknown report type', async () => {
    await expect(ReportService.generateReport('INVOICES')).rejects.toMatchObject({ statusCode: 400 });
  });

  describe('tasks report', () => {
    it('leaves out tasks of deleted projects', async () => {
      await ReportService.generateReport('TASKS');

      expect(prismaMock.task.findMany.mock.calls[0][0].where).toEqual({ project: { isDeleted: false } });
    });

    it('applies the status and priority filters', async () => {
      await ReportService.generateReport('TASKS', { status: 'TODO', priority: 'HIGH' });

      expect(prismaMock.task.findMany.mock.calls[0][0].where).toEqual({
        project: { isDeleted: false },
        status: 'TODO',
        priority: 'HIGH',
      });
    });

    it('lists task details with assignee names', async () => {
      prismaMock.task.findMany.mockResolvedValue([
        {
          id: 1,
          title: 'Write report',
          project: { name: 'Website' },
          creator: { name: 'Pat' },
          status: 'TODO',
          priority: 'HIGH',
          dueDate: null,
          assignees: [{ user: { name: 'Jane' } }, { user: { name: 'Sam' } }],
        },
      ]);

      const [row] = await ReportService.generateReport('TASKS');

      expect(row).toMatchObject({ projectName: 'Website', creatorName: 'Pat', assignees: 'Jane, Sam' });
    });
  });

  describe('projects report', () => {
    it('leaves out deleted projects and counts members and tasks', async () => {
      prismaMock.project.findMany.mockResolvedValue([
        { id: 1, name: 'Website', owner: { name: 'Pat' }, members: [{ id: 1 }, { id: 2 }], tasks: [{ id: 9 }], status: 'ACTIVE' },
      ]);

      const [row] = await ReportService.generateReport('PROJECTS', { status: 'ACTIVE' });

      expect(prismaMock.project.findMany.mock.calls[0][0].where).toEqual({ isDeleted: false, status: 'ACTIVE' });
      expect(row).toMatchObject({ ownerName: 'Pat', membersCount: 2, tasksCount: 1 });
    });
  });

  describe('users report', () => {
    it('applies the role and status filters and counts projects', async () => {
      prismaMock.user.findMany.mockResolvedValue([
        { id: 1, name: 'Pat', ownedProjects: [{ id: 1 }], projectMembers: [{ id: 1 }, { id: 2 }] },
      ]);

      const [row] = await ReportService.generateReport('USERS', { role: 'PROJECT_MANAGER', status: 'ACTIVE' });

      expect(prismaMock.user.findMany.mock.calls[0][0].where).toEqual({ role: 'PROJECT_MANAGER', status: 'ACTIVE' });
      expect(row).toMatchObject({ ownedProjectsCount: 1, joinedProjectsCount: 2 });
    });
  });
});
