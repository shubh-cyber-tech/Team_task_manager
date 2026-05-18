import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const memberships = await prisma.projectMember.findMany({
    where: { userId: req.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  if (projectIds.length === 0) {
    return res.json({
      stats: { total: 0, todo: 0, inProgress: 0, done: 0, overdue: 0 },
      overdueTasks: [],
      recentTasks: [],
      myTasks: [],
      projects: [],
    });
  }

  const today = new Date(new Date().toDateString());

  const [tasks, projects] = await Promise.all([
    prisma.task.findMany({
      where: { projectId: { in: projectIds } },
      include: {
        project: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, name: true },
    }),
  ]);

  const stats = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === 'TODO').length,
    inProgress: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
    done: tasks.filter((t) => t.status === 'DONE').length,
    overdue: tasks.filter(
      (t) => t.dueDate && t.status !== 'DONE' && new Date(t.dueDate) < today
    ).length,
  };

  const withMeta = (t) => ({
    ...t,
    isOverdue: t.dueDate && t.status !== 'DONE' && new Date(t.dueDate) < today,
  });

  const overdueTasks = tasks
    .filter((t) => t.dueDate && t.status !== 'DONE' && new Date(t.dueDate) < today)
    .map(withMeta)
    .slice(0, 10);

  const myTasks = tasks
    .filter((t) => t.assignedToId === req.userId && t.status !== 'DONE')
    .map(withMeta)
    .slice(0, 10);

  const recentTasks = tasks.map(withMeta).slice(0, 10);

  res.json({ stats, overdueTasks, recentTasks, myTasks, projects });
});

export default router;
